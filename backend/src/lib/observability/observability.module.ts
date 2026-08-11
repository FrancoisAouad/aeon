import { Global, Module } from '@nestjs/common';
import { PrometheusService } from './prometheus/prometheus.service.js';

/**
 * ObservabilityModule
 *
 * Provides:
 *  - PrometheusService (metrics collection + /metrics endpoint data)
 *
 * OTel and Pyroscope are initialized in instrumentation.ts before Nest boots.
 * They don't need DI — they hook into Node.js automatically.
 *
 * The interceptor and middleware are registered in AppModule to ensure
 * they apply to all routes.
 */
@Global()
@Module({
  providers: [PrometheusService],
  exports: [PrometheusService],
})
export class ObservabilityModule {}
