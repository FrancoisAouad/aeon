import { Inject, Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { Logger } from '../../global/logger/logger';
import { dbQueryDuration, dbQueryTotal, dbConnectionPoolSize } from '../observability/prometheus/prometheus.config';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private poolMetricsInterval: NodeJS.Timer;
  private initialized = false;

  public constructor(@Inject(Logger) private readonly logger: Logger) {
    super();
  }

  async onModuleInit() {
    if (this.initialized) return;
    this.initialized = true;

    try {
      await this.$connect();
      await this.$queryRaw`SELECT 1`;

      this.$use(async (params, next) => {
        const end = dbQueryDuration.startTimer({
          operation: params.action,
          table: params.model || 'unknown',
        });

        try {
          const result = await next(params);
          end({ success: 'true' });
          dbQueryTotal.inc({ operation: params.action, table: params.model || 'unknown', success: 'true' });
          return result;
        } catch (err) {
          end({ success: 'false' });
          dbQueryTotal.inc({ operation: params.action, table: params.model || 'unknown', success: 'false' });
          throw err;
        }
      });

      this.startPoolMetrics();
    } catch (e) {
      this.initialized = false;
      throw e;
    }
  }

  private startPoolMetrics() {
    this.poolMetricsInterval = setInterval(async () => {
      try {
        const result = await this.$queryRaw<any[]>`
          SELECT
            count(*) as total,
            count(*) FILTER (WHERE state = 'active') as active,
            count(*) FILTER (WHERE state = 'idle') as idle,
            count(*) FILTER (WHERE wait_event IS NOT NULL) as waiting
          FROM pg_stat_activity
          WHERE datname = current_database()
        `;
        const row = result[0];
        dbConnectionPoolSize.set({ state: 'active' }, Number(row.active));
        dbConnectionPoolSize.set({ state: 'idle' }, Number(row.idle));
        dbConnectionPoolSize.set({ state: 'waiting' }, Number(row.waiting));
      } catch (err) {
        this.logger.error('Failed to collect pool metrics', { system: 'database' }, { err });
      }
    }, 10000);
  }

  onModuleDestroy() {
    if (this.poolMetricsInterval) {
      clearInterval(this.poolMetricsInterval);
    }
  }

  async checkDatabaseConnection() {
    try {
      await this.$queryRaw`SELECT 1`;
    } catch (e) {
      this.logger.error('Failed to connect to Database', { system: 'database' }, { err: e });
    }
  }
}
