/**
 * Observability Instrumentation — Enterprise Configuration
 *
 * MUST be the first import in main.ts (before NestJS, Prisma, or any other module).
 *
 * Initializes:
 *  1. Pyroscope 0.4.x — continuous wall + heap profiling (both enabled by default)
 *  2. OpenTelemetry    — distributed tracing with auto-instrumentation
 */
import * as pyroscope from '@pyroscope/nodejs';
import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { resourceFromAttributes } from '@opentelemetry/resources';
import { ATTR_SERVICE_NAME, ATTR_SERVICE_VERSION } from '@opentelemetry/semantic-conventions';
import { BatchSpanProcessor } from '@opentelemetry/sdk-trace-base';

let sdk: NodeSDK | null = null;

export const initObservability = () => {
  const serviceName = process.env.OTEL_SERVICE_NAME || 'aeon-backend';
  const env = process.env.NODE_ENV || 'development';
  const version = process.env.APP_VERSION || '0.0.1';

  // ═══════════════════════════════════════════════════════════════════════════
  // 1. PYROSCOPE — Continuous Profiling
  //    v0.4.x: start() enables both wall (CPU) and heap profiling by default.
  //    Profile types exposed: wall, inuse_objects, inuse_space, alloc_objects,
  //    alloc_space, samples.
  // ═══════════════════════════════════════════════════════════════════════════
  try {
    pyroscope.init({
      serverAddress: process.env.PYROSCOPE_URL || 'http://localhost:4040',
      appName: process.env.PYROSCOPE_APPLICATION_NAME,
      tags: {
        env,
        version,
        service: process.env.PYROSCOPE_APPLICATION_NAME,
      },
    });

    pyroscope.start();
    console.log('[Observability] Pyroscope started — wall + heap profiling enabled');
  } catch (err) {
    console.warn('[Observability] Pyroscope init failed — profiling disabled:', (err as Error).message);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 2. OPENTELEMETRY — Distributed Tracing
  // ═══════════════════════════════════════════════════════════════════════════
  try {
    const traceExporter = new OTLPTraceExporter({
      url: process.env.OTEL_EXPORTER_URL || 'http://localhost:4318/v1/traces',
      headers: process.env.OTEL_EXPORTER_HEADERS ? JSON.parse(process.env.OTEL_EXPORTER_HEADERS) : {},
    });

    sdk = new NodeSDK({
      resource: resourceFromAttributes({
        [ATTR_SERVICE_NAME]: serviceName,
        [ATTR_SERVICE_VERSION]: version,
        'deployment.environment': env,
        'host.name': process.env.HOSTNAME || 'unknown',
        'service.namespace': 'aeon',
        'service.instance.id': process.env.INSTANCE_ID || `${serviceName}-${process.pid}`,
      }),

      spanProcessors: [
        new BatchSpanProcessor(traceExporter, {
          maxQueueSize: 2048,
          maxExportBatchSize: 512,
          scheduledDelayMillis: 5000,
          exportTimeoutMillis: 30000,
        }),
      ],

      instrumentations: [
        getNodeAutoInstrumentations({
          '@opentelemetry/instrumentation-http': {
            enabled: true,
            ignoreIncomingRequestHook: (req) => {
              const url = req.url || '';
              return /^\/(health|metrics|favicon\.ico)/.test(url);
            },
          },

          '@opentelemetry/instrumentation-express': {
            enabled: true,
          },

          '@opentelemetry/instrumentation-pg': {
            enabled: true,
            enhancedDatabaseReporting: true,
          },

          '@opentelemetry/instrumentation-redis': {
            enabled: true,
          },

          '@opentelemetry/instrumentation-ioredis': {
            enabled: true,
          },

          '@opentelemetry/instrumentation-fs': { enabled: false },
          '@opentelemetry/instrumentation-dns': { enabled: false },
          '@opentelemetry/instrumentation-net': { enabled: false },
        }),
      ],
    });

    sdk.start();
    console.log(`[Observability] OpenTelemetry started — tracing ${serviceName}@${version} (${env})`);
  } catch (err) {
    console.warn('[Observability] OpenTelemetry init failed — tracing disabled:', (err as Error).message);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 3. GRACEFUL SHUTDOWN
  // ═══════════════════════════════════════════════════════════════════════════
  const shutdown = async (signal: string) => {
    console.log(`[Observability] ${signal} received — flushing telemetry...`);
    try {
      const promises: Promise<void>[] = [];

      if (sdk) {
        promises.push(
          sdk.shutdown().catch((err) => {
            console.warn('[Observability] OTel shutdown error:', (err as Error).message);
          }),
        );
      }

      try {
        pyroscope.stop();
      } catch {
        // best-effort
      }

      await Promise.race([Promise.all(promises), new Promise<void>((resolve) => setTimeout(resolve, 10000))]);
    } finally {
      process.exit(0);
    }
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
};
