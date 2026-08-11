# Observability

> How telemetry flows and how to instrument the services. See
> [ARCHITECTURE.md](ARCHITECTURE.md) for why the observability stack is built
> from upstream charts rather than hand-written manifests.

```
backend / chatbot
      │
      │  OTLP (traces + metrics)
      ▼
 OTel Collector  ──── metrics ────▶ Prometheus ──▶ Grafana
      │                                               ▲
      ├──── traces ────▶ Tempo ───────────────────────┤
      │                                               │
      (log shipping not wired up yet - see README)     │
                                                        │
 ollama (continuous profiling) ──▶ Pyroscope ──────────┘
```

Prometheus also scrapes `backend:8021/metrics`, `chatbot:8001/metrics` and the
collector's own exporter directly, independent of the OTel Collector's metrics
pipeline. There is no static scrape config: Prometheus is run by the
**Prometheus Operator** (via `kube-prometheus-stack`), which builds its scrape
config from `ServiceMonitor` resources. Ours live in
`helm/aeon/charts/observability/templates/servicemonitors.yaml` and are driven
by `serviceMonitors.targets` in that chart's `values.yaml` - add a target there
to scrape something new.

## Instrumenting the backend (NestJS)

```bash
pnpm add @opentelemetry/sdk-node \
         @opentelemetry/auto-instrumentations-node \
         @opentelemetry/exporter-trace-otlp-http \
         @opentelemetry/exporter-metrics-otlp-http \
         @opentelemetry/sdk-metrics
```

Create `src/tracing.ts` and import it **before** everything else in `main.ts`:

```typescript
// src/tracing.ts
import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-http';
import { PeriodicExportingMetricReader } from '@opentelemetry/sdk-metrics';
import { Resource } from '@opentelemetry/resources';
import { SemanticResourceAttributes } from '@opentelemetry/semantic-conventions';

const sdk = new NodeSDK({
  resource: new Resource({
    [SemanticResourceAttributes.SERVICE_NAME]: process.env.OTEL_SERVICE_NAME || 'nestjs-api',
    [SemanticResourceAttributes.DEPLOYMENT_ENVIRONMENT]: process.env.NODE_ENV || 'development',
  }),
  traceExporter: new OTLPTraceExporter({
    url: `${process.env.OTEL_EXPORTER_OTLP_ENDPOINT}/v1/traces`,
  }),
  metricReader: new PeriodicExportingMetricReader({
    exporter: new OTLPMetricExporter({
      url: `${process.env.OTEL_EXPORTER_OTLP_ENDPOINT}/v1/metrics`,
    }),
    exportIntervalMillis: 15000,
  }),
  instrumentations: [getNodeAutoInstrumentations()],
});

sdk.start();
process.on('SIGTERM', () => sdk.shutdown());
```

```typescript
// main.ts
import './tracing';   // ← must be first import
import { NestFactory } from '@nestjs/core';
// ...
```

`OTEL_EXPORTER_OTLP_ENDPOINT` and `OTEL_SERVICE_NAME` are already set on the
`backend` Deployment (see `helm/aeon/charts/backend/templates/configmap.yaml`).

## Instrumenting the chatbot (FastAPI)

```bash
pip install opentelemetry-sdk \
            opentelemetry-exporter-otlp-proto-http \
            opentelemetry-instrumentation-fastapi \
            opentelemetry-instrumentation-httpx
```

```python
from opentelemetry import trace, metrics
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor
from opentelemetry.sdk.metrics import MeterProvider
from opentelemetry.sdk.metrics.export import PeriodicExportingMetricReader
from opentelemetry.exporter.otlp.proto.http.trace_exporter import OTLPSpanExporter
from opentelemetry.exporter.otlp.proto.http.metric_exporter import OTLPMetricExporter
from opentelemetry.instrumentation.fastapi import FastAPIInstrumentor
from opentelemetry.sdk.resources import Resource
import os

OTEL_ENDPOINT = os.getenv("OTEL_EXPORTER_OTLP_ENDPOINT", "http://otel-collector:4318")
SERVICE_NAME  = os.getenv("OTEL_SERVICE_NAME", "aeon-chatbot")

resource = Resource.create({"service.name": SERVICE_NAME})

tracer_provider = TracerProvider(resource=resource)
tracer_provider.add_span_processor(
    BatchSpanProcessor(OTLPSpanExporter(endpoint=f"{OTEL_ENDPOINT}/v1/traces"))
)
trace.set_tracer_provider(tracer_provider)

metric_reader = PeriodicExportingMetricReader(
    OTLPMetricExporter(endpoint=f"{OTEL_ENDPOINT}/v1/metrics"),
    export_interval_millis=15000,
)
metrics.set_meter_provider(MeterProvider(resource=resource, metric_readers=[metric_reader]))

app = FastAPI()
FastAPIInstrumentor.instrument_app(app)
```

## Pre-provisioned Grafana dashboards

Dashboard JSON lives in `helm/aeon/charts/observability/files/dashboards/`.
Each file is rendered into a ConfigMap labelled `grafana_dashboard: "1"`;
Grafana's sidecar watches for that label and loads them automatically, so
adding a dashboard is just dropping a `.json` file in that directory - no
provisioning file, no volume mount, no chart change. They land in the `aeon`
folder in Grafana (set by the `grafana_folder` annotation).

- `aeon-backend.json` - backend request/error/latency
- `aeon-logs.json` - Loki log explorer
- `otel-dashboard.json` - OTel Collector pipeline health
- `pyroscope-dashboard.json` - continuous profiling
- `tenant-dashboard.json` - per-tenant metrics

Datasources are provisioned by `kube-prometheus-stack`: Prometheus is wired up
by the stack itself, and Loki/Tempo/Pyroscope are declared under
`kube-prometheus-stack.grafana.additionalDataSources` in
`helm/aeon/values.yaml`. `defaultDashboardsEnabled` also brings in the
upstream Kubernetes dashboards for free.

Useful dashboards to import by ID (Grafana UI → Dashboards → Import) if you
add exporters later:

| Service        | Dashboard ID |
|----------------|-------------|
| Node Exporter  | 1860        |
| PostgreSQL     | 9628        |
| Redis          | 763         |
