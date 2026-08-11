import { Inject, Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './prisma-types.js';
import config from '../../config/config.js';
import { Logger } from '../../global/logger/logger.js';
import { dbQueryDuration, dbQueryTotal, dbConnectionPoolSize } from '../observability/prometheus/prometheus.config.js';

function buildClient(connectionString: string) {
  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter }).$extends({
    name: 'query-metrics',
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          const end = dbQueryDuration.startTimer({
            operation,
            table: model || 'unknown',
          });

          try {
            const result = await query(args);
            end({ success: 'true' });
            dbQueryTotal.inc({ operation, table: model || 'unknown', success: 'true' });
            return result;
          } catch (err) {
            end({ success: 'false' });
            dbQueryTotal.inc({ operation, table: model || 'unknown', success: 'false' });
            throw err;
          }
        },
      },
    },
  });
}

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  public readonly client: ReturnType<typeof buildClient>;
  private poolMetricsInterval: NodeJS.Timeout;
  private initialized = false;

  public constructor(@Inject(Logger) private readonly logger: Logger) {
    this.client = buildClient(config().postgres.url);
  }

  async onModuleInit() {
    if (this.initialized) return;
    this.initialized = true;

    try {
      await this.client.$connect();
      await this.client.$queryRaw`SELECT 1`;

      this.startPoolMetrics();
    } catch (e) {
      this.initialized = false;
      throw e;
    }
  }

  private startPoolMetrics() {
    this.poolMetricsInterval = setInterval(async () => {
      try {
        const result = await this.client.$queryRaw<any[]>`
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
      await this.client.$queryRaw`SELECT 1`;
    } catch (e) {
      this.logger.error('Failed to connect to Database', { system: 'database' }, { err: e });
    }
  }
}
