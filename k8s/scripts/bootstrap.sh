#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# bootstrap.sh - the local entry point. Stands up a kind cluster (if it
# doesn't already exist), builds and loads the two app images, and installs
# the aeon Helm chart into it.
#
# Idempotent - safe to re-run any time you change code or chart values.
# Everything kind-specific lives in this script, never in the charts
# themselves - the same charts install unmodified against a real EKS cluster
# with `helm upgrade --install aeon ./helm/aeon -n <namespace>` (no -f
# values-kind.yaml, and skip straight to that command instead of running
# this script).
#
# Usage:
#   ./scripts/bootstrap.sh                 # cluster "aeon", namespace "aeon"
#   CLUSTER_NAME=dev NAMESPACE=team1 ./scripts/bootstrap.sh
#   ./scripts/bootstrap.sh -f my-secrets.yaml --set backend.oauth.googleClientId=...
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

CLUSTER_NAME="${CLUSTER_NAME:-aeon}"
NAMESPACE="${NAMESPACE:-aeon}"
RELEASE="${RELEASE:-aeon}"
CONTAINER_ENGINE="${CONTAINER_ENGINE:-podman}"   # or "docker"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
K8S_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
REPO_ROOT="$(cd "${K8S_DIR}/.." && pwd)"

echo "==> Cluster: ${CLUSTER_NAME}  Namespace: ${NAMESPACE}  Release: ${RELEASE}"

# ── 1. Cluster ────────────────────────────────────────────────────────────
# Attempt creation and tolerate the specific "already exists" failure,
# rather than pre-checking with `kind get clusters` and string-matching -
# that list call proved racy/unreliable against the podman provider.
echo "==> Ensuring kind cluster '${CLUSTER_NAME}' exists"
if create_output=$(kind create cluster --name "${CLUSTER_NAME}" --config "${K8S_DIR}/kind/kind-config.yaml" 2>&1); then
  echo "${create_output}"
elif echo "${create_output}" | grep -qi "already exist"; then
  echo "==> kind cluster '${CLUSTER_NAME}' already exists - continuing"
else
  echo "${create_output}" >&2
  exit 1
fi
kubectl config use-context "kind-${CLUSTER_NAME}" >/dev/null

# ── 2. Namespace ─────────────────────────────────────────────────────────
if ns_output=$(kubectl create namespace "${NAMESPACE}" 2>&1); then
  echo "${ns_output}"
elif echo "${ns_output}" | grep -qi "already exist"; then
  echo "==> Namespace '${NAMESPACE}' already exists - continuing"
else
  echo "${ns_output}" >&2
  exit 1
fi

# ── 3. Operators ─────────────────────────────────────────────────────────
# Operators must be installed and their webhooks actually serving before the
# aeon chart submits the custom resources they reconcile - hence a separate
# release plus --wait, rather than an umbrella dependency. See the note in
# helm/aeon/Chart.yaml. Set INSTALL_OPERATORS=false to skip (e.g. on a
# cluster where a platform team already manages them).
if [ "${INSTALL_OPERATORS:-true}" = "true" ]; then
  echo "==> Installing operators"

  # CloudNativePG - manages the postgres Cluster CR.
  helm repo add cnpg https://cloudnative-pg.github.io/charts >/dev/null 2>&1 || true
  helm repo update cnpg >/dev/null
  helm upgrade --install cnpg cnpg/cloudnative-pg \
    --namespace cnpg-system --create-namespace --wait --timeout 5m

  # KubeBlocks - manages the qdrant Cluster CR. Qdrant has no OSS operator of
  # its own, so KubeBlocks provides the operator-managed lifecycle. The addon
  # carries the qdrant ClusterDefinition the CR references.
  helm repo add kubeblocks https://apecloud.github.io/helm-charts >/dev/null 2>&1 || true
  helm repo update kubeblocks >/dev/null
  helm upgrade --install kubeblocks-crds kubeblocks/kubeblocks-crds \
    --namespace kb-system --create-namespace --wait --timeout 5m
  helm upgrade --install kubeblocks kubeblocks/kubeblocks \
    --namespace kb-system --create-namespace --wait --timeout 10m
  helm upgrade --install kubeblocks-addon-qdrant kubeblocks/qdrant \
    --namespace kb-system --wait --timeout 5m
else
  echo "==> INSTALL_OPERATORS=false - skipping operator install"
fi

# ── 3b. Ingress controller ───────────────────────────────────────────────
# Ingress is an API, not an implementation - without a controller the Ingress
# objects the chart creates do nothing. kind ships none, so install one here.
#
# The kind-specific part: a kind node is a container with no cloud load
# balancer behind it, so a Service type=LoadBalancer would sit at <pending>
# forever. Instead the controller binds hostPort 80/443 on the node, which
# kind/kind-config.yaml maps through to the host - so http://localhost works.
# It is pinned to the ingress-ready node by the label set in that same file.
if [ "${INSTALL_INGRESS:-true}" = "true" ]; then
  echo "==> Installing ingress-nginx"
  helm repo add ingress-nginx https://kubernetes.github.io/ingress-nginx >/dev/null 2>&1 || true
  helm repo update ingress-nginx >/dev/null
  helm upgrade --install ingress-nginx ingress-nginx/ingress-nginx \
    --namespace ingress-nginx --create-namespace --wait --timeout 5m \
    --set controller.hostPort.enabled=true \
    --set controller.service.type=NodePort \
    --set controller.nodeSelector."ingress-ready"=true \
    --set controller.tolerations[0].key=node-role.kubernetes.io/control-plane \
    --set controller.tolerations[0].operator=Exists \
    --set controller.tolerations[0].effect=NoSchedule \
    --set controller.watchIngressWithoutClass=true
else
  echo "==> INSTALL_INGRESS=false - skipping ingress-nginx install"
fi

# ── 4. Build + load the app images ──────────────────────────────────────
echo "==> Building backend:local (${CONTAINER_ENGINE})"
"${CONTAINER_ENGINE}" build -t backend:local "${REPO_ROOT}/backend"
echo "==> Building chatbot:local (${CONTAINER_ENGINE})"
"${CONTAINER_ENGINE}" build -t chatbot:local "${REPO_ROOT}/chatbot"
echo "==> Building frontend:local (${CONTAINER_ENGINE})"
"${CONTAINER_ENGINE}" build -t frontend:local "${REPO_ROOT}/frontend"

echo "==> Loading images into ${CLUSTER_NAME}"
kind load docker-image backend:local --name "${CLUSTER_NAME}"
kind load docker-image chatbot:local --name "${CLUSTER_NAME}"
kind load docker-image frontend:local --name "${CLUSTER_NAME}"

# ── 5. Install/upgrade the chart ────────────────────────────────────────
echo "==> helm upgrade --install ${RELEASE}"
helm upgrade --install "${RELEASE}" "${K8S_DIR}/helm/aeon" \
  --namespace "${NAMESPACE}" \
  -f "${K8S_DIR}/helm/aeon/values-kind.yaml" \
  "$@"

# ── 6. Wait + print access info ─────────────────────────────────────────
echo "==> Waiting for rollout"
# postgres is a CloudNativePG Cluster - the operator manages Pods and PVCs
# directly, there is no StatefulSet to poll, so wait on the CR's condition.
kubectl wait --for=condition=Ready -n "${NAMESPACE}" \
  cluster.postgresql.cnpg.io/postgres --timeout=300s || true
kubectl rollout status -n "${NAMESPACE}" deployment/backend --timeout=180s || true
kubectl rollout status -n "${NAMESPACE}" deployment/chatbot --timeout=180s || true
kubectl rollout status -n "${NAMESPACE}" deployment/frontend --timeout=180s || true

cat <<EOF

==> Done. Some useful commands:

  kubectl get pods -n ${NAMESPACE}

  # Ingress is enabled locally - no port-forward needed:
  #   http://localhost:8080/          frontend
  #   http://localhost:8080/api/v2    backend
  #   http://localhost:8080/api/v1    chatbot
  #   http://localhost:8080/grafana   grafana
  #
  # port-forward is still there if the ingress controller is skipped:
  #   kubectl port-forward -n ${NAMESPACE} svc/backend 5021:5021

  # Grafana admin password:
  kubectl get secret -n ${NAMESPACE} grafana-admin -o jsonpath='{.data.password}' | base64 -d && echo
EOF
