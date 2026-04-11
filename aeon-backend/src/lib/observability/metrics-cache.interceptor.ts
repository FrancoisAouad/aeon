import { Injectable, NestInterceptor, ExecutionContext, CallHandler, Inject } from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { cacheHitsTotal, cacheMissesTotal } from './prometheus/prometheus.config';

@Injectable()
export class CacheMetricsInterceptor implements NestInterceptor {
  constructor(@Inject(CACHE_MANAGER) private cache: Cache) {}

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<any>> {
    const req = context.switchToHttp().getRequest();
    const key = `cache:${req.method}:${req.path}`;
    const cached = await this.cache.get(key);

    if (cached) {
      cacheHitsTotal.inc({ cache_name: 'redis' });
    } else {
      cacheMissesTotal.inc({ cache_name: 'redis' });
    }

    return next.handle();
  }
}
