import { Global, Module } from '@nestjs/common';
import { MetricService } from './metrics.service';

@Global()
@Module({
  providers: [MetricService],
  exports: [MetricService],
})
export class MetricsModule {}
