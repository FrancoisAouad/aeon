import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { Request, Response } from 'express';
import {
  httpRequestDuration,
  httpRequestTotal,
  httpRequestDurationSummary,
  httpErrorsTotal,
  httpRequestSize,
  httpResponseSize,
} from './metrics.config';

@Injectable()
export class MetricsInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx = context.switchToHttp();
    const req = ctx.getRequest<Request>();
    const route = req.route?.path || req.path;
    const method = req.method;
    const end = httpRequestDuration.startTimer({ method, route });
    const endSummary = httpRequestDurationSummary.startTimer({ method, route });

    const contentLength = parseInt(req.headers['content-length'] || '0', 10);
    if (contentLength > 0) {
      httpRequestSize.observe({ method, route }, contentLength);
    }

    return next.handle().pipe(
      tap({
        next: () => {
          const res = ctx.getResponse<Response>();
          const statusCode = String(res.statusCode);
          end({ status_code: statusCode });
          endSummary();
          httpRequestTotal.inc({ method, route, status_code: statusCode });

          const resLength = parseInt(res.getHeader('content-length')?.toString() || '0', 10);
          if (resLength > 0) {
            httpResponseSize.observe({ method, route, status_code: statusCode }, resLength);
          }
        },
        error: (err) => {
          const statusCode = String(err.status || 500);
          end({ status_code: statusCode });
          endSummary();
          httpRequestTotal.inc({ method, route, status_code: statusCode });
          httpErrorsTotal.inc({
            method,
            route,
            status_code: statusCode,
            error_type: statusCode.startsWith('4') ? 'client' : 'server',
          });
        },
      }),
    );
  }
}
