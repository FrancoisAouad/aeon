# Aeon Observability Stack

## Architecture

```
NestJS / FastAPI
      │
      │  OTLP (traces + metrics + logs)
      ▼
 OTel Collector  ──── metrics ────▶ Prometheus ──▶ Grafana
      │                                               ▲
      ├──── traces ────▶ Tempo ──────────────────────┤
      │                                               │
      └──── logs  ────▶ Loki ──────────────────────┘

postgres-exporter ──▶ Prometheus
redis-exporter    ──▶ Prometheus
qdrant /metrics   ──▶ Prometheus (scraped directly)
ollama /metrics   ──▶ Prometheus (scraped directly)
EKS node_exporter ──▶ Prometheus (DaemonSet on EKS)
```

---

## Grafana Teams (OSS RBAC via org roles)

| Team        | Grafana Role | Access                              |
|-------------|--------------|-------------------------------------|
| cloudops    | Admin        | Full access, manage datasources      |
| development | Editor       | Create/edit dashboards               |
| support     | Viewer       | Read-only                            |

Create users via Grafana UI (Admin → Users) and assign roles.

---

## Integrating OpenTelemetry

### Aeon Backend API

Install:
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

In `main.ts`, import it first:
```typescript
import './tracing';   // ← must be first import
import { NestFactory } from '@nestjs/core';
// ...
```

---

### Aeon Chatbot

Install:
```bash
pip install opentelemetry-sdk \
            opentelemetry-exporter-otlp-proto-http \
            opentelemetry-instrumentation-fastapi \
            opentelemetry-instrumentation-sqlalchemy \
            opentelemetry-instrumentation-httpx
```

In your `main.py`:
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
SERVICE_NAME  = os.getenv("OTEL_SERVICE_NAME", "fastapi-aeon")

resource = Resource.create({"service.name": SERVICE_NAME})

# Traces
tracer_provider = TracerProvider(resource=resource)
tracer_provider.add_span_processor(
    BatchSpanProcessor(OTLPSpanExporter(endpoint=f"{OTEL_ENDPOINT}/v1/traces"))
)
trace.set_tracer_provider(tracer_provider)

# Metrics
metric_reader = PeriodicExportingMetricReader(
    OTLPMetricExporter(endpoint=f"{OTEL_ENDPOINT}/v1/metrics"),
    export_interval_millis=15000,
)
meter_provider = MeterProvider(resource=resource, metric_readers=[metric_reader])
metrics.set_meter_provider(meter_provider)

app = FastAPI()
FastAPIInstrumentor.instrument_app(app)
```

---

## Recommended Grafana Dashboards (import by ID)

| Service        | Dashboard ID |
|----------------|-------------|
| Node Exporter  | 1860        |
| PostgreSQL     | 9628        |
| Redis          | 763         |
| NestJS / Node  | 11159       |
| OTel Collector | 15983       |
| Loki Logs      | 13639       |
| Tempo Traces   | built-in    |

Import via Grafana UI → Dashboards → Import → enter ID.

---

## .env additions needed

```env
# Grafana
GRAFANA_ADMIN_PASSWORD=changeme
GRAFANA_SECRET_KEY=a_long_random_string

# Postgres exporter (reuse existing vars)
POSTGRES_USER=aeon
POSTGRES_PASSWORD=yourpassword
POSTGRES_DB=aeon-backend
```