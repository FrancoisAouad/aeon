import { Injectable } from '@nestjs/common';
import errorMessages from './alarms.errorMessages.js';
import { AlarmsRepository } from './alarms.repository.js';
import { AlarmData, AlarmInterface, PrismaUpdateAlarm, HistoryDataList } from './alarms.interfaces.js';
import { Logger } from '../global/logger/logger.js';
import { Query, Success } from '../global/global.interfaces.js';
import { HttpException } from '../global/exceptions/exception.js';
import { handleAggregationOptions } from '../utils/common-utils.js';

@Injectable()
export class AlarmsService {
  constructor(private readonly logger: Logger, private readonly alarmsRepository: AlarmsRepository) {}

  public async create(body: AlarmInterface): Promise<Success> {
    try {
      const { clientId, ...restOfBody } = body;

      await this.alarmsRepository.create({
        ...restOfBody,
        alarmName: body.alarmName.trim(),
        tenantId: body.tenantId,
        client: { connect: { id: clientId } },
      });

      return { success: true };
    } catch (err) {
      this.logger.error('Create Error', { service: 'AlarmsService' }, { err });
      throw new HttpException(errorMessages().alarmAlreadyExists);
    }
  }

  public async update(id: string, body: PrismaUpdateAlarm): Promise<Success> {
    try {
      const current = await this.alarmsRepository.findOne({ id });
      if (!current) throw new HttpException(errorMessages().alarmNotFound);

      if (body.state && body.state !== current.state) {
        await this.alarmsRepository.transaction(async (tx) => {
          const updated = await tx.alarm.update({ where: { id }, data: body });
          await tx.alarmEvent.create({
            data: {
              alarmId: id,
              tenantId: current.tenantId,
              fromState: current.state,
              toState: updated.state,
            },
          });
        });
      } else {
        await this.alarmsRepository.update({ id }, body);
      }

      return { success: true };
    } catch (err) {
      this.logger.error('Update Error', { service: 'AlarmsService' }, { err });
      throw new HttpException(errorMessages().alarmUpdateFailed);
    }
  }

  public async findHistory(id: string): Promise<HistoryDataList> {
    const data = await this.alarmsRepository.findHistory(id);
    return { data };
  }

  public async findOne(id: string): Promise<AlarmData> {
    const data = await this.alarmsRepository.findOne({ id });
    if (!data) throw new HttpException(errorMessages().alarmNotFound);
    return { data };
  }

  public async findMany(query: Query): Promise<any> {
    const options = handleAggregationOptions(query, {
      defaultSortKey: 'createdAt',
      searchFields: ['alarmName', 'clientId', 'instance'],
      maxLimit: 100,
    });

    const { orderBy, skip, take, where, page } = options;
    const hasFilters = Object.keys(where).length > 0;

    let data: any[];
    let total: number;

    if (hasFilters) {
      this.logger.info('findMany: using exact count (filtered)', { service: 'AlarmsService' });
      [data, total] = await this.alarmsRepository.findManyWithCount(where, orderBy, skip, take);
    } else {
      this.logger.info('findMany: using estimated count (unfiltered)', { service: 'AlarmsService' });
      [data, total] = await Promise.all([this.alarmsRepository.findMany(where, orderBy, skip, take), this.alarmsRepository.estimatedCount('Alarm')]);
    }

    return {
      data,
      meta: {
        total,
        page,
        limit: take,
        totalPages: Math.ceil(total / take),
      },
    };
  }

  public async delete(id: string): Promise<Success> {
    await this.alarmsRepository.delete({ id });
    return { success: true };
  }
}
