# Architecture

Why this deployment is shaped the way it is.

[README.md](README.md) covers *how to run it*, [OBSERVABILITY.md](OBSERVABILITY.md)
covers *how telemetry flows*. This file covers *why*, including the places
where the deliberate choice was to do less.

---

## The guiding rule

> Match the tool to the problem. Use boring Kubernetes primitives for
> everything that is genuinely simple, and reach for an operator only where
> the thing being run is genuinely hard.

Almost every decision below falls out of that one sentence. A Deployment is
not a lesser choice than an operator — for a stateless HTTP service it is the
*correct* choice, and reaching for more machinery would be a mistake, not an
upgrade.

The second rule, which shapes the layering: **the charts describe the
application, not the environment.** Nothing under `templates/` knows whether
it is running on a laptop or on EKS.

---

## Two layers

```
┌─ platform ──────────────────────────────────────────────────┐
│  installed by scripts/bootstrap.{sh,ps1}, before the app     │
│                                                              │
│  CloudNativePG operator        KubeBlocks operator           │
│  (cnpg-system)                 (kb-system)                   │
└──────────────────────────────────────────────────────────────┘
                            ▼  provides CRDs + reconcilers
┌─ application ───────────────────────────────────────────────┐
│  helm/aeon  -  one release, one namespace                    │
│                                                              │
│  Deployments        StatefulSets       Custom Resources      │
│  backend            ollama             postgres  (CNPG)      │
│  chatbot            n8n                qdrant    (KubeBlocks)│
│  frontend                                                    │
│  redis                                                       │
│  otel-collector                                              │
│                                                              │
│  + kube-prometheus-stack, loki, tempo, pyroscope (upstream)  │
│  + observability (our glue: dashboards, ServiceMonitors)     │
└──────────────────────────────────────────────────────────────┘
```

The split exists for one concrete reason, explained under
[Operator ordering](#operator-ordering-is-load-bearing) — it is not
architectural taste.

---

## What runs how, and why

### Stateless services → plain Deployment

`backend`, `chatbot`, `frontend`, `otel-collector`

These are HTTP processes with no local state. A Deployment plus a Service is
the complete, correct answer. Nothing here needs ordered startup, stable
network identity, or persistent volumes, so nothing here gets a StatefulSet.

### redis → Deployment, deliberately *without* a PVC

This is the decision most likely to look like an oversight, so: it's
intentional.

Redis in this project is only a cache — `backend` uses it through NestJS's
`CacheModule` with `cache-manager-redis-store`. Nothing is stored there that
isn't reconstructable from Postgres. Losing the Redis pod costs a cold cache
for a few seconds, not data.

Given that, an operator (or even a PVC) would add failover machinery,
replication, and backup surface to protect state we have explicitly decided
not to keep. It also isn't free: there is no official open-source Redis
operator — Redis Inc.'s operator targets Redis Enterprise, a commercial
product — so adopting one means adopting a community project for no benefit.

If Redis ever holds sessions, queues, or anything authoritative, this decision
should be revisited. Today it doesn't.

### ollama, n8n → StatefulSet + PVC

Both keep local state worth surviving a restart: `ollama` caches model blobs
(re-downloadable, but slow), `n8n` stores workflows and credentials
(genuinely not reproducible). Stable identity plus a volume is all they need —
no operator exists for either, and neither is complex enough to want one.

### postgres → CloudNativePG operator

Postgres is the case operators were invented for. Failover, backups, PITR,
replica management, and safe minor-version upgrades are hard, stateful,
domain-specific problems, and a StatefulSet gives you *none* of them — it
gives you a pod with a disk and leaves the database expertise to you.

CloudNativePG is a mature, CNCF-hosted, widely adopted OSS operator, so this
is a clean "official operator" case.

Practical consequences worth knowing:

- **It uses its own operand images.** CNPG runs its own instance manager in
  place of the upstream entrypoint, so the stock `postgres:18` image is off
  the supported path. `values.yaml` pins
  `ghcr.io/cloudnative-pg/postgresql:18`; leave `image.repository` empty to
  let the operator choose its own tested default instead.
- **There is no StatefulSet to inspect.** CNPG manages Pods and PVCs
  directly. `kubectl rollout status statefulset/postgres` matches nothing;
  use `kubectl get cluster.postgresql.cnpg.io`.
- **Bootstrap credentials must be a `kubernetes.io/basic-auth` Secret** —
  that's what `bootstrap.initdb.secret` expects.

### qdrant → KubeBlocks operator

Qdrant holds real data: the per-tenant vector collections the chatbot
searches. That argues for the same treatment as Postgres.

The honest complication: **Qdrant has no open-source operator.** Their
operator ships only with the commercial Hybrid Cloud offering. So the choice
was between the vendor's OSS Helm chart (a StatefulSet, no lifecycle
management) and a general-purpose database operator. KubeBlocks fills that
gap — it provides operator-managed backup, restore, and scaling for engines
that lack a first-party operator.

Because the KubeBlocks `Cluster` API has changed across major versions, the
chart keeps the API shape in values (`kubeblocks.apiVersion`, `clusterDef`,
`serviceVersion`) rather than hardcoding it in the template. If the installed
addon disagrees, adjust values — don't edit templates.

### Observability → upstream charts, not hand-written manifests

This started as five hand-rolled subcharts with config copied out of the old
docker-compose setup. That was the wrong shape: it meant maintaining
Prometheus scrape configs, Grafana datasource provisioning, and Loki/Tempo
storage config by hand, forever, with no upstream to track.

Now:

- **`kube-prometheus-stack`** brings the Prometheus Operator, Prometheus, and
  Grafana. Scrape targets come from `ServiceMonitor` resources instead of a
  static file — adding a scrape target is adding a few lines of values, not
  editing a config blob.
- **`loki`, `tempo`, `pyroscope`** come from Grafana's own charts.
- **`observability/`** is the only observability chart we still own, and it's
  deliberately thin: Grafana dashboards as ConfigMaps, plus the
  `ServiceMonitor`s for our own services. Nothing else.

Dashboards are picked up by Grafana's sidecar via a `grafana_dashboard: "1"`
label, so adding one is dropping a `.json` file into
`charts/observability/files/dashboards/` — no provisioning file, no volume
mount, no template change.

---

## Deliberate simplifications

Things intentionally *not* built. Each is a real option that was considered
and rejected for now — recorded so the absence reads as a decision rather
than an oversight.

| Not built | Why not |
|---|---|
| Service mesh / mTLS | Deferred to phase 2 by choice: get the stack working over plain HTTP first. Adding a mesh multiplies the number of things that can break while you're still proving the basics. |
| Redis operator / PVC | See above — it's a cache. |
| Log-shipping DaemonSet | `kubectl logs` is adequate at this size. Promtail/Alloy is the next step when logs need to be searchable in Loki, not before. |
| Gateway API instead of Ingress | Gateway API is the modern successor and Ingress is effectively frozen, but it needs its own controller and a rewrite of four working manifests to buy nothing this stack currently needs (no traffic splitting, no cross-namespace routing, no mesh). Revisit when one of those becomes real. |
| NetworkPolicies, PDBs, HPAs | Meaningful on a multi-node production cluster; noise on a single-node kind cluster with one replica of everything. Add them with the cluster that needs them. |
| Alertmanager | Enabled by default in `kube-prometheus-stack`, turned off here — there is nowhere to route alerts to yet. |
| Postgres backups | CNPG makes this a small amount of config (`spec.backup` + `ScheduledBackup`), but it needs an object store to point at. Wire it up when there's a bucket. |
| A custom secrets manager | Helm's `lookup` idiom covers generate-once-and-keep. External Secrets Operator earns its place when secrets need to come from AWS Secrets Manager — not while they're cluster-local. |

The consistent principle: **added machinery has to earn its keep.** Every
operator, sidecar, and CRD is another thing to install, upgrade, debug, and
explain. The stack is already running three control planes; that is the
budget spent, and it was spent on the two datastores and the metrics pipeline
because those are where it buys something real.

---

## Load-bearing details

Things that look arbitrary but will break if changed casually.

### Operator ordering is load-bearing

CloudNativePG and KubeBlocks are installed as **separate Helm releases,
before** the aeon chart. They are not umbrella dependencies, and this is not
stylistic.

Helm applies a release in a single pass. If the operator and its custom
resources are in the same release, the `Cluster` CR gets submitted while the
operator's validating webhook is *registered but not yet serving* — and the
API server rejects it. The install fails, confusingly, on a resource that is
perfectly valid.

`kube-prometheus-stack` is the deliberate exception: it bundles operator and
CRs together, is explicitly engineered for single-release install, and the
resources in play here (`Prometheus`, `ServiceMonitor`) have no validating
webhook. Only `PrometheusRule` and `AlertmanagerConfig` do, and this chart
ships neither.

### Migrations run in an initContainer, not a Helm hook

The obvious design — a `pre-install` hook Job running `prisma migrate
deploy` — cannot work here. `pre-install` hooks fire *before* the release's
own resources exist, so on a fresh install the Job would try to reach a
Postgres cluster that hasn't been created yet.

As an initContainer on the backend pod it: waits for the database, blocks the
app container until the schema is current, and retries for free via pod
restart. `prisma migrate deploy` is idempotent and advisory-locked, so this is
safe on every pod start and with multiple replicas.

### ExternalName Services hide the operators

Both operators generate their own service names (`postgres-rw`,
`qdrant-qdrant`). Rather than teaching every consumer those names, the
`postgres` and `qdrant` charts each ship an `ExternalName` Service aliasing
the plain name to the generated one.

So `backend` connects to `postgres:5432` and `chatbot` to `qdrant:6334`,
exactly as they would without an operator. **The app charts do not know an
operator is involved** — which is what makes it possible to swap the
implementation later without touching them.

(The alias uses a fully-qualified target. A bare `postgres-rw` is returned as
a CNAME and leaves resolution to the client's search path, which is fragile.)

### One credential, one source of truth

`postgres-auth` is a `kubernetes.io/basic-auth` Secret because CloudNativePG
requires that type for `bootstrap.initdb.secret`. The backend reads the *same*
`password` key from that same Secret rather than keeping its own copy.

Similarly, the chatbot does not generate its own `SECRET_KEY` — it reads the
backend's JWT signing secret directly, because it only ever *verifies* tokens
that the backend issues. Two copies of a shared secret is a bug waiting to
happen.

Generated secrets use Helm's `lookup`-and-reuse idiom: random on first
install, preserved on every upgrade. An upgrade never rotates a credential out
from under a running pod.

---

## Local vs. real clusters

The charts are environment-agnostic; the environment lives in values.

| Concern | Default (works on EKS as-is) | Local override |
|---|---|---|
| Storage class | `""` → cluster's default (`gp3` via EBS CSI) | `standard` (kind local-path) |
| Images | Registry URI, `pullPolicy: Always` | `*:local`, `IfNotPresent`, side-loaded via `kind load` |
| Ingress | `nginx` class, **disabled** - no controller is guaranteed | **enabled**, plus ingress-nginx installed by the bootstrap script |
| Sizing | Prod-lite requests/limits | Trimmed to fit a laptop |

Everything kind-specific is confined to `values-kind.yaml`,
`kind/kind-config.yaml`, and the bootstrap scripts. A real deployment is the
same chart with the overlay dropped:

```bash
helm upgrade --install aeon ./helm/aeon -n <namespace>
```

`values-kind.yaml` also disables node-exporter, kube-state-metrics, and the
cluster-level scrape targets — on a single-node kind cluster those are mostly
memory spent on data nobody looks at.

---

## Where this goes next

Roughly in order of when each stops being optional:

1. **mTLS between services** (phase 2, already scoped). Istio in sidecar mode:
   its sidecar *is* Envoy, so injection plus a namespace-scoped `STRICT`
   `PeerAuthentication` gets per-pod mTLS with certificates managed by
   `istiod`, instead of hand-written Envoy config per service. Two known
   gotchas: hook Jobs need their sidecar told to quit
   (`POST localhost:15020/quitquitquit`) or they never reach `Completed`, and
   the operator namespaces manage their own TLS so they likely want
   `PERMISSIVE` or exclusion.
2. **Postgres backups** — small config change, needs a bucket.
3. **Log shipping into Loki** — Alloy/Promtail DaemonSet.
4. **Real ingress on EKS** — the `Ingress` objects already exist and are on
   locally; on EKS they need an ingress class backed by the AWS Load Balancer
   Controller, plus real hostnames instead of the local path-based routing.
5. **External Secrets Operator** — when secrets should come from AWS Secrets
   Manager rather than being cluster-generated.
6. **HA** — every stateful component is currently single-replica. CNPG and
   KubeBlocks both scale with a values change; the observability stores need
   object storage first.
