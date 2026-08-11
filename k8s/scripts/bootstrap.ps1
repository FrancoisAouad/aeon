<#
.SYNOPSIS
  Local entry point for Windows/PowerShell. Stands up a kind cluster (if it
  doesn't already exist), builds and loads the two app images, and installs
  the aeon Helm chart into it.

.DESCRIPTION
  Idempotent - safe to re-run any time you change code or chart values.
  Everything kind-specific lives in this script, never in the charts
  themselves - the same charts install unmodified against a real EKS cluster
  with `helm upgrade --install aeon ./helm/aeon -n <namespace>` (no
  values-kind.yaml, and skip straight to that command instead of running
  this script).

  Cluster/namespace/release/engine are read from environment variables, not
  named parameters - PowerShell's positional parameter binding does not mix
  safely with pass-through helm args like `-f` or `--set` (it will silently
  swallow or misassign them), so everything on the command line after the
  script name is forwarded to `helm upgrade --install` untouched.

.PARAMETER HelmArgs
  Everything passed on the command line is forwarded to
  `helm upgrade --install`, e.g. `-f a-values-file.yaml` or `--set x=y`.

.EXAMPLE
  .\scripts\bootstrap.ps1

.EXAMPLE
  $env:CLUSTER_NAME = "dev"; $env:NAMESPACE = "team1"; .\scripts\bootstrap.ps1

.EXAMPLE
  .\scripts\bootstrap.ps1 -f helm/aeon/values-app-only.yaml --set n8n.enabled=false

.EXAMPLE
  $env:CONTAINER_ENGINE = "podman"; .\scripts\bootstrap.ps1
#>
param(
    [Parameter(ValueFromRemainingArguments = $true)]
    [string[]]$HelmArgs
)

function Invoke-Checked {
    param([string]$Description)
    if ($LASTEXITCODE -ne 0) {
        throw "$Description failed (exit code $LASTEXITCODE)"
    }
}

$ClusterName     = if ($env:CLUSTER_NAME) { $env:CLUSTER_NAME } else { "aeon" }
$Namespace       = if ($env:NAMESPACE) { $env:NAMESPACE } else { "aeon" }
$ReleaseName     = if ($env:RELEASE) { $env:RELEASE } else { "aeon" }
$ContainerEngine = if ($env:CONTAINER_ENGINE) { $env:CONTAINER_ENGINE } else { "podman" }

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$K8sDir    = (Resolve-Path (Join-Path $ScriptDir "..")).Path
$RepoRoot  = (Resolve-Path (Join-Path $K8sDir "..")).Path

Write-Host "==> Cluster: $ClusterName  Namespace: $Namespace  Release: $ReleaseName"

# ── 1. Cluster ──────────────────────────────────────────────────────────
# Attempt creation and tolerate the specific "already exists" failure,
# rather than pre-checking with `kind get clusters` and string-matching -
# that list call proved racy/unreliable against the podman provider.
Write-Host "==> Ensuring kind cluster '$ClusterName' exists"
$createOutput = kind create cluster --name $ClusterName --config (Join-Path $K8sDir "kind\kind-config.yaml") 2>&1 | Out-String
Write-Host $createOutput.Trim()
if ($LASTEXITCODE -ne 0) {
    if ($createOutput -match "already exist") {
        Write-Host "==> kind cluster '$ClusterName' already exists - continuing"
    } else {
        throw "kind create cluster failed (exit code $LASTEXITCODE)"
    }
}
kubectl config use-context "kind-$ClusterName" | Out-Null

# ── 2. Namespace ─────────────────────────────────────────────────────────
$nsOutput = kubectl create namespace $Namespace 2>&1 | Out-String
if ($LASTEXITCODE -ne 0) {
    if ($nsOutput -match "already exist") {
        Write-Host "==> Namespace '$Namespace' already exists - continuing"
    } else {
        Write-Host $nsOutput.Trim()
        throw "kubectl create namespace failed (exit code $LASTEXITCODE)"
    }
} else {
    Write-Host $nsOutput.Trim()
}

# ── 3. Operators ─────────────────────────────────────────────────────────
# Operators must be installed and their webhooks actually serving before the
# aeon chart submits the custom resources they reconcile - hence a separate
# release plus --wait, rather than an umbrella dependency. See the note in
# helm/aeon/Chart.yaml. Set $env:INSTALL_OPERATORS = "false" to skip.
if ($env:INSTALL_OPERATORS -ne "false") {
    Write-Host "==> Installing operators"

    # CloudNativePG - manages the postgres Cluster CR.
    helm repo add cnpg https://cloudnative-pg.github.io/charts *>$null
    helm repo update cnpg *>$null
    helm upgrade --install cnpg cnpg/cloudnative-pg `
        --namespace cnpg-system --create-namespace --wait --timeout 5m
    Invoke-Checked "helm install cloudnative-pg operator"

    # KubeBlocks - manages the qdrant Cluster CR. Qdrant has no OSS operator of
    # its own, so KubeBlocks provides the operator-managed lifecycle. The addon
    # carries the qdrant ClusterDefinition the CR references.
    helm repo add kubeblocks https://apecloud.github.io/helm-charts *>$null
    helm repo update kubeblocks *>$null
    helm upgrade --install kubeblocks-crds kubeblocks/kubeblocks-crds `
        --namespace kb-system --create-namespace --wait --timeout 5m
    Invoke-Checked "helm install kubeblocks CRDs"
    helm upgrade --install kubeblocks kubeblocks/kubeblocks `
        --namespace kb-system --create-namespace --wait --timeout 10m
    Invoke-Checked "helm install kubeblocks operator"
    helm upgrade --install kubeblocks-addon-qdrant kubeblocks/qdrant `
        --namespace kb-system --wait --timeout 5m
    Invoke-Checked "helm install kubeblocks qdrant addon"
} else {
    Write-Host "==> INSTALL_OPERATORS=false - skipping operator install"
}

# ── 3b. Ingress controller ───────────────────────────────────────────────
# Ingress is an API, not an implementation - without a controller the Ingress
# objects the chart creates do nothing. kind ships none, so install one here.
#
# The kind-specific part: a kind node is a container with no cloud load
# balancer behind it, so a Service type=LoadBalancer would sit at <pending>
# forever. Instead the controller binds hostPort 80/443 on the node, which
# kind\kind-config.yaml maps through to the host - so http://localhost works.
# It is pinned to the ingress-ready node by the label set in that same file.
if ($env:INSTALL_INGRESS -ne "false") {
    Write-Host "==> Installing ingress-nginx"
    helm repo add ingress-nginx https://kubernetes.github.io/ingress-nginx *>$null
    helm repo update ingress-nginx *>$null
    helm upgrade --install ingress-nginx ingress-nginx/ingress-nginx `
        --namespace ingress-nginx --create-namespace --wait --timeout 5m `
        --set controller.hostPort.enabled=true `
        --set controller.service.type=NodePort `
        --set controller.nodeSelector."ingress-ready"=true `
        --set controller.tolerations[0].key=node-role.kubernetes.io/control-plane `
        --set controller.tolerations[0].operator=Exists `
        --set controller.tolerations[0].effect=NoSchedule `
        --set controller.watchIngressWithoutClass=true
    Invoke-Checked "helm install ingress-nginx"
} else {
    Write-Host "==> INSTALL_INGRESS=false - skipping ingress-nginx install"
}

# ── 4. Build + load the app images ──────────────────────────────────────
Write-Host "==> Building backend:local ($ContainerEngine)"
& $ContainerEngine build -t backend:local (Join-Path $RepoRoot "backend")
Invoke-Checked "$ContainerEngine build backend"

Write-Host "==> Building chatbot:local ($ContainerEngine)"
& $ContainerEngine build -t chatbot:local (Join-Path $RepoRoot "chatbot")
Invoke-Checked "$ContainerEngine build chatbot"

Write-Host "==> Building frontend:local ($ContainerEngine)"
& $ContainerEngine build -t frontend:local (Join-Path $RepoRoot "frontend")
Invoke-Checked "$ContainerEngine build frontend"

Write-Host "==> Loading images into $ClusterName"
kind load docker-image backend:local --name $ClusterName
Invoke-Checked "kind load backend:local"
kind load docker-image chatbot:local --name $ClusterName
Invoke-Checked "kind load chatbot:local"
kind load docker-image frontend:local --name $ClusterName
Invoke-Checked "kind load frontend:local"

# ── 5. Install/upgrade the chart ────────────────────────────────────────
Write-Host "==> helm upgrade --install $ReleaseName"
$chartPath  = Join-Path $K8sDir "helm\aeon"
$kindValues = Join-Path $K8sDir "helm\aeon\values-kind.yaml"
helm upgrade --install $ReleaseName $chartPath --namespace $Namespace -f $kindValues @HelmArgs
Invoke-Checked "helm upgrade --install"

# ── 6. Wait + print access info ─────────────────────────────────────────
Write-Host "==> Waiting for rollout"
# postgres is a CloudNativePG Cluster - the operator manages Pods and PVCs
# directly, there is no StatefulSet to poll, so wait on the CR's condition.
kubectl wait --for=condition=Ready -n $Namespace cluster.postgresql.cnpg.io/postgres --timeout=300s
kubectl rollout status -n $Namespace deployment/backend --timeout=180s
kubectl rollout status -n $Namespace deployment/chatbot --timeout=180s
kubectl rollout status -n $Namespace deployment/frontend --timeout=180s

Write-Host ""
Write-Host "==> Done. Some useful commands:"
Write-Host ""
Write-Host "  kubectl get pods -n $Namespace"
Write-Host ""
Write-Host "  Ingress is enabled locally - no port-forward needed:"
Write-Host "    http://localhost:8080/          frontend"
Write-Host "    http://localhost:8080/api/v2    backend"
Write-Host "    http://localhost:8080/api/v1    chatbot"
Write-Host "    http://localhost:8080/grafana   grafana"
Write-Host ""
Write-Host "  port-forward is still there if the ingress controller is skipped:"
Write-Host "    kubectl port-forward -n $Namespace svc/backend 5021:5021"
Write-Host ""
Write-Host "  # Grafana admin password:"
Write-Host "  [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String(`$(kubectl get secret -n $Namespace grafana-admin -o jsonpath='{.data.password}')))"
