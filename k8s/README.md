# aeon on Kubernetes

Helm charts for the whole aeon platform - postgres, redis, qdrant, ollama, n8n,
the `backend`, `chatbot` and `frontend` services, and the
Grafana/Loki/Prometheus/Tempo/Pyroscope/OTel observability stack.

> This file is the **how**. See [ARCHITECTURE.md](ARCHITECTURE.md) for the
> **why** - which components are operator-managed and which are deliberately
> kept simple - and [OBSERVABILITY.md](OBSERVABILITY.md) for how telemetry
> flows.

The charts are written for a real cluster (EKS, reached with plain
`kubectl`/`helm`) - nothing in `helm/` assumes kind. Locally, `kind` (running
on Podman) stands in for EKS because that's what fits on a laptop; every
kind-only concern (building images, loading them into the cluster,
local-path storage) lives in the bootstrap scripts and `values-kind.yaml`,
never in the charts themselves. See [How this maps to EKS](#how-this-maps-to-eks).

## Layout

```
k8s/
  kind/kind-config.yaml     single-node local cluster definition
  scripts/bootstrap.sh      local entry point (bash / macOS / Linux / git-bash)
  scripts/bootstrap.ps1     local entry point (PowerShell / Windows) - same behavior
  helm/aeon/                 the umbrella chart
    values.yaml               environment-neutral defaults
    values-kind.yaml           local-only overlay (storage class, pull policy, trimmed sizing)
    values-app-only.yaml       skip the observability stack
    values-observability-only.yaml  skip the app-facing components
    charts/                    subcharts, each independently installable
```

Per-component `<name>.enabled` flags in `values.yaml` control what the
umbrella installs.

## How each component is run

Components are deployed according to what they actually are, not uniformly:

| Component | Managed as | Why |
|---|---|---|
| `backend`, `chatbot`, `frontend` | Deployment | Stateless services - plain Kubernetes APIs are the right fit |
| `otel-collector` | Deployment | Stateless pipeline; config from a ConfigMap |
| `redis` | Deployment, no PVC | Used purely as a cache. Losing it costs a cache miss, not data - an operator would add failover machinery for state we deliberately don't keep |
| `ollama` | StatefulSet + PVC | Model blobs are a re-downloadable cache, but worth not re-pulling on every restart |
| `n8n` | StatefulSet + PVC | Holds workflows/credentials |
| `postgres` | **CloudNativePG operator** (`Cluster` CR) | Real data. CNPG is the mature, widely-adopted OSS Postgres operator - handles failover, backups, PITR, minor-version upgrades |
| `qdrant` | **KubeBlocks operator** (`Cluster` CR) | Real data. Qdrant has no OSS operator of its own (theirs ships only with commercial Hybrid Cloud), so KubeBlocks provides operator-managed lifecycle |
| `prometheus`, `grafana` | **Prometheus Operator** via upstream `kube-prometheus-stack` | Scrape config comes from `ServiceMonitor` CRs instead of a hand-maintained file |
| `loki`, `tempo`, `pyroscope` | Upstream Grafana charts | Vendor-maintained; no operator needed |
| `observability` | Our own glue chart | Ships the Grafana dashboards + the `ServiceMonitor`s for our services |

### Operators are installed separately, on purpose

`bootstrap.sh`/`.ps1` install CloudNativePG and KubeBlocks as their **own Helm
releases before** the aeon chart. This is not incidental: an operator cannot
live in the same release as the custom resources it reconciles. Helm applies a
release in one pass, so the `Cluster` CR gets submitted while the operator's
validating webhook is registered but not yet serving, and the API server
rejects it.

`kube-prometheus-stack` is the exception and *is* a normal dependency - it
bundles operator and CRs together and is explicitly engineered for
single-release install, and the CRs in play here (`Prometheus`,
`ServiceMonitor`) have no validating webhook.

Set `INSTALL_OPERATORS=false` to skip the operator step on a cluster where a
platform team already manages them.

The scripts also install **ingress-nginx** for the same reason: `Ingress` is
an API, not an implementation, and kind ships no controller - without one the
`Ingress` objects the charts create would do nothing. Skip it with
`INSTALL_INGRESS=false`.

## Prerequisites

- [Podman](https://podman.io/) (`podman machine init && podman machine start`)
- [kind](https://kind.sigs.k8s.io/) built against Podman:
  ```bash
  export KIND_EXPERIMENTAL_PROVIDER=podman
  ```
  Set that in your shell profile so every `kind` command picks it up - kind
  talks to whatever container runtime this variable points at.
- `kubectl` and `helm` (3.x)

## Local setup

Every step below has a bash form and a PowerShell form - use whichever
matches your shell. Both scripts do exactly the same thing.

1. **Create the cluster** (or let the bootstrap script do it for you - step 3):

   bash:
   ```bash
   export KIND_EXPERIMENTAL_PROVIDER=podman
   kind create cluster --name aeon --config kind/kind-config.yaml
   ```

   PowerShell:
   ```powershell
   $env:KIND_EXPERIMENTAL_PROVIDER = "podman"
   kind create cluster --name aeon --config kind\kind-config.yaml
   ```

2. **Create the namespace** (also handled by the bootstrap script if you skip this):

   bash / PowerShell (identical - `kubectl` doesn't care which shell called it):
   ```
   kubectl create namespace aeon
   ```

3. **Run the bootstrap script** from `k8s/`:

   bash:
   ```bash
   ./scripts/bootstrap.sh
   ```

   PowerShell:
   ```powershell
   .\scripts\bootstrap.ps1
   ```

   This builds `backend:local`, `chatbot:local`, and `frontend:local` from
   `../backend`, `../chatbot`, and `../frontend` (with Podman by default -
   see below), loads them into the kind cluster, and runs
   `helm upgrade --install aeon ./helm/aeon -n aeon -f helm/aeon/values-kind.yaml`.
   It's idempotent and safe to re-run: the cluster and namespace steps check
   whether they already exist and print `already exists - skipping create`
   instead of erroring, and the image build/load/helm steps are naturally
   safe to repeat. Re-run it any time you change application code or chart
   values.

   Override the cluster/namespace/release name:

   bash (env vars):
   ```bash
   CLUSTER_NAME=dev NAMESPACE=team1 ./scripts/bootstrap.sh
   ```

   PowerShell (env vars - same as bash; PowerShell's positional parameter
   binding doesn't mix safely with pass-through `-f`/`--set` args, so the
   script takes cluster/namespace/release/engine from the environment
   instead of named parameters):
   ```powershell
   $env:CLUSTER_NAME = "dev"; $env:NAMESPACE = "team1"
   .\scripts\bootstrap.ps1
   ```
   Images are built with **podman** by default. Set
   `$env:CONTAINER_ENGINE = "docker"` (or `CONTAINER_ENGINE=docker` in bash)
   to use Docker instead.

   Anything appended to the command is passed through to `helm upgrade`, e.g.
   to install only the app-facing components, or to supply the OAuth/SMTP
   values that can't be auto-generated:

   bash:
   ```bash
   ./scripts/bootstrap.sh -f helm/aeon/values-app-only.yaml --set n8n.enabled=false
   ./scripts/bootstrap.sh --set backend.oauth.googleClientId=... --set backend.oauth.googleClientSecret=...
   ```

   PowerShell:
   ```powershell
   .\scripts\bootstrap.ps1 -f helm/aeon/values-app-only.yaml --set n8n.enabled=false
   .\scripts\bootstrap.ps1 --set backend.oauth.googleClientId=... --set backend.oauth.googleClientSecret=...
   ```

## How secrets work

There's no `.env` file and no checked-in secrets file. Every secret a
component needs to invent for itself (the postgres password, backend JWT
signing secrets, the n8n encryption key) is generated on first install with
Helm's `lookup`+`randAlphaNum` idiom and then *reused* on every subsequent
`helm upgrade` - upgrades never rotate a secret out from under a running pod.

Two cross-chart links worth knowing:

- `postgres-auth` is a `kubernetes.io/basic-auth` Secret, because that's what
  CloudNativePG's `bootstrap.initdb.secret` requires. The backend reads the
  same `password` key, so the credential has exactly one source of truth.
- The chatbot's `SECRET_KEY` isn't generated separately - it reads the
  `backend` chart's Secret directly, since the chatbot only *verifies* JWTs
  that `backend` issues.

Read a generated secret back out at any time:

bash:
```bash
kubectl get secret -n aeon postgres-auth -o jsonpath='{.data.password}' | base64 -d
kubectl get secret -n aeon backend-auth -o jsonpath='{.data.access-token-secret}' | base64 -d
kubectl get secret -n aeon grafana -o jsonpath='{.data.admin-password}' | base64 -d
```

PowerShell (no `base64 -d`, so decode explicitly):
```powershell
function Get-SecretValue($Namespace, $Secret, $Key) {
    $b64 = kubectl get secret -n $Namespace $Secret -o jsonpath="{.data.$Key}"
    [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($b64))
}

Get-SecretValue aeon postgres-auth password
Get-SecretValue aeon backend-auth access-token-secret
Get-SecretValue aeon grafana admin-password
```

Database migrations (`prisma migrate deploy`) run in an **initContainer** on
the backend pod, not a Helm hook - a `pre-install` hook would fire before the
release's own postgres `Cluster` exists and could never connect on a fresh
install. As an initContainer it waits for the database, blocks the app
container until the schema is current, and retries for free via pod restart.

Values that have to come from outside the cluster (OAuth client id/secret,
SMTP creds) default to empty strings in `values.yaml` and are supplied at
install time with `--set` or your own `-f` values file - see
`helm/aeon/charts/backend/values.yaml` for the full list under `oauth:`/`smtp:`.

## How this maps to EKS

The exact same charts install against a real cluster with no kind overlay:

```bash
helm upgrade --install aeon ./helm/aeon -n <namespace>
```

- `image.repository` would point at an ECR URI (pushed by CI) instead of a
  locally-built, `kind load docker-image`'d tag.
- `storageClassName` is left empty by default, so the cluster's own default
  StorageClass is used - `gp3`/`gp2` via the EBS CSI driver on EKS, `standard`
  (kind's local-path provisioner) locally once `values-kind.yaml` sets it
  explicitly.
- `Ingress` resources (`backend`, `chatbot`, `frontend`, `grafana`) are
  `enabled: false` in the base values and switched on by `values-kind.yaml`,
  since no controller is guaranteed to exist on an arbitrary cluster. On EKS,
  enable them, point `ingress.className` at the AWS Load Balancer Controller's
  class, and set a real `ingress.host` per service instead of the local
  path-based routing.

## Accessing services locally

Ingress is enabled by default locally - the bootstrap script installs
ingress-nginx, and `kind/kind-config.yaml` maps a host port into the node.
Everything is reachable under `http://localhost:8080`, no port-forward and no
hosts-file entry:

| URL | Service |
|---|---|
| http://localhost:8080/ | frontend |
| http://localhost:8080/api/v2 | backend |
| http://localhost:8080/api/v1 | chatbot |
| http://localhost:8080/grafana | grafana |

**Why 8080 and not 80:** rootless Podman cannot bind privileged ports
(`rootlessport cannot expose privileged port 80`), so the host side of the
mapping is 8080/8443. Inside the node the ingress controller still listens on
80/443. If you would rather use `http://localhost` directly, raise the limit
inside the Podman VM and change `hostPort` back to 80/443 in
`kind/kind-config.yaml`:

```bash
podman machine ssh 'echo "net.ipv4.ip_unprivileged_port_start=80" | sudo tee -a /etc/sysctl.conf && sudo sysctl -p'
```

Routing is by **path**, not hostname, on purpose: host-based rules would need
`*.aeon.local` entries in the hosts file on every machine (Windows in
particular won't resolve arbitrary `*.localhost` names). The two services
already namespace themselves cleanly - backend serves `/api/v2`, chatbot
serves `/api/v1` - and ingress-nginx matches the longest prefix first, so the
frontend's `/` is a safe catch-all.

If you skip the controller (`INSTALL_INGRESS=false`), port-forward still works:

```bash
kubectl port-forward -n aeon svc/backend 5021:5021
kubectl port-forward -n aeon svc/chatbot 8000:8000
kubectl port-forward -n aeon svc/frontend 8080:80
kubectl port-forward -n aeon svc/grafana 3000:80
```

> Enabling ingress changed `kind/kind-config.yaml` (port mappings + the
> `ingress-ready` node label). kind only reads that file at creation time, so
> an **existing cluster won't pick it up** - recreate it:
> `kind delete cluster --name aeon` then re-run the bootstrap script.

Operator-managed components are inspected through their CRs, not Deployments:

```bash
kubectl get cluster.postgresql.cnpg.io -n aeon        # postgres
kubectl get cluster.apps.kubeblocks.io -n aeon         # qdrant
```

## Resource cost

The full stack now runs three control planes (CloudNativePG, KubeBlocks,
Prometheus Operator) on top of the workloads. That is fine on a real cluster
and heavy on a laptop. `values-kind.yaml` already trims the worst of it -
Alertmanager off, node-exporter/kube-state-metrics and the cluster-level
scrape targets off, smaller Prometheus retention and requests.

To go slimmer still, drop what you're not exercising:

```bash
# Data stores + services only, no observability at all
./scripts/bootstrap.sh -f helm/aeon/values-app-only.yaml

# ...and skip the operators too if you don't need postgres/qdrant
INSTALL_OPERATORS=false ./scripts/bootstrap.sh \
  -f helm/aeon/values-app-only.yaml \
  --set postgres.enabled=false --set qdrant.enabled=false
```

## Scope / what's deliberately not here yet

- **No log-shipping DaemonSet.** Pod logs go through `kubectl logs` for now;
  a Promtail/Grafana Alloy DaemonSet would be the next step to get them into
  Loki.
- **Ingress is local-only so far.** The bootstrap script installs
  ingress-nginx for kind and the charts enable `Ingress` there. On a real
  cluster you supply the controller (e.g. the AWS Load Balancer Controller on
  EKS), set `ingress.className`, and swap the local path-based routing for
  real hostnames.
- **Ingress, not Gateway API.** Gateway API is the modern successor and
  Ingress is effectively frozen, but it needs its own controller and buys
  nothing this stack currently needs (no traffic splitting, no cross-namespace
  routing). Worth revisiting when one of those becomes real.
- **No NetworkPolicies, PodDisruptionBudgets, or HorizontalPodAutoscalers.**
  Real hardening options worth adding later, not required for a first working
  stack.
- **No backups configured.** CloudNativePG supports scheduled backups and PITR
  to object storage - worth wiring up (`spec.backup` + a `ScheduledBackup`)
  once there's a bucket to point at.
- **mTLS between services is phase 2, not built yet.** The plan is Istio in
  sidecar mode - its sidecar *is* Envoy, so automatic sidecar injection plus a
  namespace-scoped `PeerAuthentication` (`STRICT`) gives per-pod Envoy mTLS
  managed by `istiod` instead of hand-written Envoy configs. Two gotchas to
  handle then: the ollama model-pull hook Job needs its sidecar told to quit
  (`POST localhost:15020/quitquitquit`) or the Job never reaches `Completed`,
  and CloudNativePG/KubeBlocks manage their own intra-cluster TLS, so those
  namespaces likely want to stay out of the mesh or use `PERMISSIVE`.

See [OBSERVABILITY.md](OBSERVABILITY.md) for wiring up OpenTelemetry in the
app services and the list of pre-provisioned Grafana dashboards.
