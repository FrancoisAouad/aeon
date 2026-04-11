import { collectDefaultMetrics, register } from 'prom-client';
import { Injectable, OnModuleInit } from '@nestjs/common';
import { appInfo, processStartTime } from './prometheus.config';

@Injectable()
export class PrometheusService implements OnModuleInit {
  onModuleInit() {
    appInfo.set(
      {
        version: process.env.APP_VERSION || '0.0.1',
        node_env: process.env.NODE_ENV || 'development',
      },
      1,
    );
    processStartTime.set(Date.now() / 1000);
  }

  async getMetrics(): Promise<string> {
    return register.metrics();
  }

  getContentType(): string {
    return register.contentType;
  }
}
