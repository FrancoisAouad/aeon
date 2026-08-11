/**
 * Observability Interceptor
 *
 * Handles three concerns per request:
 *  1. Prometheus metrics (duration, count, size, errors, tenant counters)
 *  2. OpenTelemetry span enrichment (tenant_id attribute)
 *  3. Pyroscope label linking (tenant_id + trace_id on profile samples)
 */
import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { trace, context as otelContext } from '@opentelemetry/api';
import * as pyroscope from '@pyroscope/nodejs';
import { Request, Response } from 'express';
import {
  httpRequestDuration,
  httpRequestTotal,
  httpRequestDurationSummary,
  httpRequestSize,
  httpResponseSize,
  httpErrorsTotal,
  tenantRequestTotal,
  tenantErrorTotal,
} from './prometheus/prometheus.config.js';

@Injectable()
export class ObservabilityInterceptor implements NestInterceptor {
  intercept(execCtx: ExecutionContext, next: CallHandler): Observable<any> {
    const httpCtx = execCtx.switchToHttp();
    const req = httpCtx.getRequest<Request>();
    const res = httpCtx.getResponse<Response>();

    const route = req.route?.path || req.path;
    const method = req.method;
    const tenantId = (req.headers['x-tenant-id'] as string) || 'anonymous';

    // ── OTel: enrich active span ──────────────────────────────────────────
    const activeSpan = trace.getSpan(otelContext.active());
    const traceId = activeSpan?.spanContext().traceId || 'none';

    if (activeSpan) {
      activeSpan.setAttribute('tenant.id', tenantId);
      activeSpan.setAttribute('http.route', route);
    }

    // ── Prometheus: start timers ──────────────────────────────────────────
    const endDuration = httpRequestDuration.startTimer({ method, route });
    const endSummary = httpRequestDurationSummary.startTimer({ method, route });

    // ── Prometheus: request size ──────────────────────────────────────────
    const contentLength = parseInt(req.headers['content-length'] || '0', 10);
    if (contentLength > 0) {
      httpRequestSize.observe({ method, route }, contentLength);
    }

    // ── Pyroscope: link profile samples to tenant + trace ────────────────
    return new Observable((subscriber) => {
      pyroscope.wrapWithLabels({ tenant_id: tenantId, trace_id: traceId }, () => {
        next
          .handle()
          .pipe(
            tap({
              next: () => {
                const statusCode = String(res.statusCode);

                endDuration({ status_code: statusCode });
                endSummary();
                httpRequestTotal.inc({ method, route, status_code: statusCode });
                tenantRequestTotal.inc({ tenant_id: tenantId, method, status_code: statusCode });

                // Response size
                const resLength = parseInt(res.getHeader('content-length')?.toString() || '0', 10);
                if (resLength > 0) {
                  httpResponseSize.observe({ method, route, status_code: statusCode }, resLength);
                }
              },
              error: (err) => {
                const statusCode = String(err.status || 500);
                const errorType = statusCode.startsWith('4') ? 'client' : 'server';

                endDuration({ status_code: statusCode });
                endSummary();
                httpRequestTotal.inc({ method, route, status_code: statusCode });
                httpErrorsTotal.inc({ method, route, status_code: statusCode, error_type: errorType });
                tenantRequestTotal.inc({ tenant_id: tenantId, method, status_code: statusCode });
                tenantErrorTotal.inc({ tenant_id: tenantId, status_code: statusCode });

                // Enrich span with error
                if (activeSpan) {
                  activeSpan.setAttribute('error.type', errorType);
                  activeSpan.setAttribute('error.status_code', statusCode);
                }
              },
            }),
          )
          .subscribe(subscriber);
      });
    });
  }
}
