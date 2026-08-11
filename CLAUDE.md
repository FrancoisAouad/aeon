# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository structure

This is a multi-service monorepo, not a single app. Each top-level directory is deployed independently:

- `backend/` — NestJS (TS) REST API, the core business backend
- `chatbot/` — FastAPI (Python, async) RAG/chatbot service using Qdrant + Ollama
- `frontend/` — Vite + React 19 frontend ("aeon-cms")
- `k8s/` — Helm charts + kind tooling for deploying the whole platform to Kubernetes (local kind on Podman, or a real EKS cluster with the same charts unmodified)
- `terraform/` — AWS IaC (EKS-based). Only `state/` and `shared/` are actually built; the `envs/`/`modules/` layout in its README is a design plan, not yet implemented — check before assuming a module exists.

`backend` and `chatbot` are independent services with no direct in-process coupling found in either codebase (no HTTP calls from one to the other in source) — the only link is backend issuing a JWT that chatbot verifies locally (see chatbot's Auth note below). `backend` owns Postgres (role `aeon`, schema `aeon`); `chatbot` has no SQL database at all, only Qdrant. They're wired together only at the deployment layer (`k8s/helm/aeon`), where the `chatbot` chart reads its JWT-verification key straight out of the `backend` chart's generated Secret.

Always `cd` into the relevant service directory before running its package manager commands — there is no root-level workspace/build tool tying them together.

## Commands

### backend (pnpm, NestJS + Prisma)
```bash
pnpm install
pnpm generate          # prisma generate
pnpm deploy            # prisma migrate deploy — run before every boot
pnpm start:dev          # dev server, watch mode
pnpm start:prod          # requires `pnpm build` first
pnpm build
pnpm lint                # eslint --fix over src,apps,libs,test
pnpm format               # prettier --write
pnpm test:unit             # jest, spec files colocated under src/**/*.spec.ts
pnpm test:integration       # NODE_ENV=integration, uses test/jest.integration.json + testcontainers, needs .env.integration
```
Requires a running Postgres (schema `aeon`, see `backend/README.md` for exact `CREATE SCHEMA`/role setup) and Redis. `DB_URL` must include `?schema=aeon` or Prisma defaults to `public`.

To run a single unit test: `pnpm test:unit -- path/to/file.spec.ts` (or `-t "test name"`).

### chatbot (pip, FastAPI + Qdrant, async)
```bash
pip install -r requirements.txt
uvicorn app.main:app --reload      # dev server, port 8000
```
No database migrations — Qdrant is the only persistence layer and tenant collections are provisioned lazily at request time (see chatbot's architecture note below). No lint/test tooling is configured in this service (no ruff/black/pytest config present) — don't assume one exists.

### frontend (npm, Vite + React 19)
```bash
npm ci
npm run dev        # Vite dev server, http://localhost:5173
npm run build       # -> dist/
npm run preview
npm run lint          # eslint --fix
```
Node 24 is required (`.nvmrc`, `engines`). **Ignore `npm run start` and `npm run test`** — they invoke `react-scripts`, a leftover from a pre-Vite CRA setup; `react-scripts` is not a dependency and these scripts do not work.

### k8s (Helm + kind, Kubernetes orchestration)
```bash
cd k8s
./scripts/bootstrap.sh          # local: kind cluster + operators + build/load images + helm upgrade --install
.\scripts\bootstrap.ps1          # same thing on Windows/PowerShell
helm upgrade --install aeon ./helm/aeon -n <namespace>    # real cluster (e.g. EKS): same chart, no kind overlay
helm upgrade --install aeon ./helm/aeon -n <namespace> -f helm/aeon/values-app-only.yaml            # skip the observability stack
helm upgrade --install aeon ./helm/aeon -n <namespace> -f helm/aeon/values-observability-only.yaml  # skip the app-facing components
```
Both bootstrap scripts are idempotent (cluster/namespace creation is attempt-then-tolerate-"already exists"), default to **podman** as the container engine (`CONTAINER_ENGINE`/`$env:CONTAINER_ENGINE` to override), and take cluster/namespace/release from env vars — `bootstrap.ps1` deliberately uses env vars rather than named parameters because PowerShell's positional binding corrupts pass-through `-f`/`--set` helm args. Everything after the script name is forwarded to `helm upgrade`.

No `.env` files — secrets (postgres password, backend JWT signing secrets, n8n encryption key) are generated on first install and persisted across upgrades via Helm's `lookup` idiom; read them back with `kubectl get secret`. See `k8s/README.md`.

## Architecture

### backend
NestJS, organized by domain module under `src/`: `auth/`, `alarms/`, `clients/`, `dashboards/`, `inventories/`, `products/`, `releases/`. Each module follows a consistent file-per-concern layout: `*.controller.ts`, `*.service.ts`, `*.repository.ts`, `*.dto.ts`, `*.module.ts`, `*.interfaces.ts`, `*.types.ts`, `*.errorMessages.ts`.

- `src/lib/prisma/` — Prisma schema (`schema.prisma`), migrations, `PrismaService`/`PrismaModule`. This is the only DB access layer; despite the `TypeORM`-shaped folder naming elsewhere in Nest conventions, this project uses **Prisma**, not TypeORM.
- `src/lib/observability/` — Prometheus (`prom-client`), OpenTelemetry, Pyroscope profiling; wired globally via an `APP_INTERCEPTOR` (`ObservabilityInterceptor`) plus `ObservabilityMiddleware` applied to all routes in `AppModule`.
- `src/global/` — cross-cutting Nest primitives: `guards/` (`auth.guard.ts`, `roles.guard.ts` — JWT + role-based access), `interceptors/` (pagination), `pipes/` (validation), `exceptions/` (exception filter), `global.middleware.ts`.
- `src/config/config.ts` — centralized env parsing; `ConfigModule` loads it globally, with an `.env.integration` override path when `NODE_ENV=integration`.
- Auth: JWT (`@nestjs/jwt`) + Passport OAuth strategies for Google and Facebook under `src/auth/oauth/strategy/`; passwords hashed with bcryptjs.
- Caching: Redis, registered globally via `CacheModule` + `cache-manager-redis-store`.
- TypeScript is configured non-strict (`strictNullChecks: false`, `noImplicitAny: false`) — don't assume strict-mode guarantees when reading or writing code here.
- Integration tests live under `test/integration`, spun up against `testcontainers` (see `test/db-init`, `test/jest.integration.json`).

### chatbot
FastAPI, async throughout. **Qdrant is the only persistence layer — there is no Postgres/SQL database in this service.** `app/main.py` is the application factory: configures structured JSON logging for Loki (`app/core/logging_config.py`, documented in `logging.json`), CORS, request-logging middleware, lifespan-managed startup/shutdown of the Qdrant/Ollama clients, and mounts versioned routers. Dependency injection is plain FastAPI `Depends()` + `functools.lru_cache` singletons (`app/core/providers.py`) — no third-party DI container. That's a deliberate choice for this service's size: constructor injection, no wiring step, no decorator magic; revisit only if the dependency graph outgrows plain functions.

- `app/api/v1/` is a versioned package: `endpoints/` holds HTTP-layer route handlers only (currently just `rag.py`), and `routes.py` aggregates their `APIRouter`s into one router mounted under `API_V1_STR` in `main.py`. A future v2 would be a sibling `app/api/v2/` package mounted alongside v1, not a branch inside these files. chatbot is RAG-only by design — it has no `users`/`auth` domain modules and owns no user data.
- Auth is inter-service, not local: backend authenticates the end user and mints a JWT for the tenant/user; chatbot only verifies that token's signature/expiry locally via `app/core/auth/security.py::decode_token` against the schema in `app/core/auth/token_schema.py::TokenPayload` (shared `SECRET_KEY`, no callback to backend, no local user lookup). `app/core/dependencies.py::get_current_tenant` is the FastAPI dependency endpoints use to require it — see `rag.py`'s `/ask` and `/search` endpoints.
- `app/core/` holds all business logic, organized by technology/domain rather than a generic `modules/` wrapper: `qdrant/repository.py` (`QdrantRepository`), `ollama/embedding_service.py` (`OllamaEmbeddingService`), `auth/` (JWT verification), and `rag/` (`schema.py` for every RAG data shape — repository DTOs, service DTOs, and API request/response models — plus `service.py` for `RAGService`, the only file with business logic). Every tenant gets two Qdrant collections — `chatbot_input_{tenant_id}` (the knowledge base searched against) and `chatbot_history_{tenant_id}` (reserved for conversation history) — provisioned lazily on first request via `QdrantRepository.ensure_tenant_collections`, no manual setup step per tenant.
- Document content lives directly in each Qdrant point's payload alongside its embedding (`title`, `content`) — search and retrieval are a single Qdrant call, no separate DB fetch.
- RAG stack: Qdrant for vector storage + Ollama (`nomic-embed-text`) for embeddings — this service is a retrieval-augmented-generation/chatbot backend, functionally separate from `backend`'s business/inventory domain.

### frontend
Vite + React 19 + TypeScript, PrimeReact/PrimeFlex as the primary UI/component library (plus react-bootstrap, Sass, framer-motion, lucide-react icons, `@nivo/*` for charts). Forms via Formik + Yup.

- `src/router/` — route table plus `layouts/` (`auth-layout`, `pages-layout`) and a `protected-route.tsx` guard component.
- `src/pages/` — route-level views: home, login, forgot-password, products, product-detail, inventory, aws-alarms, chatbot, documentation, client-matrix, not-found, service-unavailable.
- `src/components/` — split by atomic design (`atoms/`, `molecules/`).
- `src/store/` — Redux Toolkit (`store.ts`, `authSlice.ts`); currently the only registered slice is auth.
- `src/providers/api-client.ts` — the single Axios instance for all API calls: injects the bearer token from `localStorage` on requests, and on responses distinguishes real connectivity failures (network error/timeout/502-504) from ordinary API errors, auto-redirecting to `/login` on 401 and reporting health into `providers/connection-state.ts` (no polling — driven by real traffic). Base URL comes from `VITE_API_URL`, defaulting to `http://localhost:5021/api/v2`.
- `src/configs/`, `src/global/` — app config/enums/default values and shared TS types respectively.

### k8s
Helm charts for the whole platform, written to be environment-agnostic (no kind-isms baked into `templates/` — image registry, storage class, and ingress class are all values). `helm/aeon/` is an umbrella chart with `<name>.enabled` toggles; a `common` library chart provides shared naming/label helpers. `values-kind.yaml` is the only kind-specific layer; `scripts/bootstrap.{sh,ps1}` is the local entry point and `kind/kind-config.yaml` defines the local cluster shape.

**Each component is deployed according to what it actually is** — don't assume everything is a StatefulSet/Deployment:
- **Stateless → plain Deployment:** `backend`, `chatbot`, `frontend`, `otel-collector`. Also `redis`, which is *only* a cache here (backend's `CacheModule`) and deliberately has no PVC.
- **Local state → StatefulSet + PVC:** `ollama` (model cache), `n8n` (workflows).
- **Operator-managed (CR, not a workload you can `kubectl rollout status`):** `postgres` is a **CloudNativePG** `Cluster` (`postgresql.cnpg.io/v1`); `qdrant` is a **KubeBlocks** `Cluster` (`apps.kubeblocks.io/v1`) — Qdrant has no OSS operator of its own. Both charts also ship an `ExternalName` Service aliasing the operator's generated service name back to plain `postgres`/`qdrant`, so app charts never learn the operator's naming scheme.
- **Observability → upstream vendor charts:** `kube-prometheus-stack` (Prometheus Operator + Prometheus + Grafana), plus `loki`, `tempo`, `pyroscope` from the Grafana repo. Prometheus scrape config comes from `ServiceMonitor` CRs, not a static file. Our own `observability` subchart is just glue: Grafana dashboard ConfigMaps (label `grafana_dashboard: "1"`, auto-discovered by Grafana's sidecar) and the `ServiceMonitor`s for our services.

**Operator install ordering is load-bearing.** CloudNativePG and KubeBlocks are installed by `bootstrap.sh` as *separate Helm releases before* the aeon chart, never as umbrella dependencies — Helm applies a release in one pass, so a `Cluster` CR would be submitted while the operator's validating webhook is registered but not yet serving, and the API server rejects it. `kube-prometheus-stack` is the deliberate exception (bundles operator+CRs, engineered for single-release install, and `ServiceMonitor`/`Prometheus` have no validating webhook). `INSTALL_OPERATORS=false` skips the operator step.

Backend DB migrations run in an **initContainer**, not a Helm hook — a `pre-install` hook fires before the release's own postgres `Cluster` exists and could never connect on a fresh install.

Secrets are generated per-component (Helm `lookup` idiom, persisted across upgrades) rather than from `.env` files. `postgres-auth` is a `kubernetes.io/basic-auth` Secret because CloudNativePG's `bootstrap.initdb.secret` requires that type; the backend reads its `password` key, so there's one source of truth. See `k8s/README.md` and `k8s/OBSERVABILITY.md`.

### terraform
AWS IaC targeting EKS. Designed using an Enterprise Layered Architecture.
- `shared/` contains common locals and outputs.
- `modules/` contains domain-scoped resources (`network`, `data`, `eks`, `edge`).
- `environments/{dev,staging,demo,prod}/` contain the layers (`state`, `network`, `data`, `eks`, `edge`).
See `terraform/README.md` for the exact execution order and architectural decisions (Native S3 locks, JSON Secret Rotation, Node Recycling). Verify a module/layer actually exists before referencing it.
