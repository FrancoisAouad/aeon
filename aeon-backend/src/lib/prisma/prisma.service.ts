import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { Logger } from '../../global/logger/logger';
import { dbQueryDuration, dbQueryTotal } from '../metrics/metrics.config';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  public constructor(@Inject(Logger) private readonly logger: Logger) {
    super();
  }

  async onModuleInit() {
    try {
      await this.$connect();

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
    } catch (e) {
      throw e;
    }
  }
  /**
   * @function checkDatabaseConnection - Method used in Health module to check for connection
   */
  async checkDatabaseConnection() {
    try {
      await this.onModuleInit();
    } catch (e) {
      this.logger.error(`Failed to connect to Database`, { system: 'database' }, { err: e });
    }
  }
}
