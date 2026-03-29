import { Injectable } from '@nestjs/common';
import errorMessages from './alarms.errorMessages';
import { AlarmsRepository } from './alarms.repository';
import { AlarmData, AlarmDataList, AlarmInterface, PrismaUpdateAlarm, HistoryDataList } from './alarms.interfaces';
import { Logger } from '../global/logger/logger';
import { Query, Success } from '../global/global.interfaces';
import { HttpException } from '../global/exceptions/exception';
import { handleAggregationOptions } from '../utils/common-utils';

@Injectable()
export class AlarmsService {
  constructor(private readonly logger: Logger, private readonly alarmsRepository: AlarmsRepository) {}

  /**
   * @function create - Initializes a new infrastructure alarm and links it to a Client
   */
  public async create(body: AlarmInterface): Promise<Success> {
    try {
      // Destructure clientId to use Prisma's nested relational syntax
      const { clientId, ...restOfBody } = body;

      await this.alarmsRepository.create({
        ...restOfBody,
        alarmName: body.alarmName.trim(),
        client: {
          connect: { id: clientId },
        },
      });

      return { success: true };
    } catch (err) {
      this.logger.error(`Create Error`, { service: 'AlarmsService' }, { err });
      throw new HttpException(errorMessages().alarmAlreadyExists);
    }
  }

  /**
   * @function update - Updates alarm config and logs state transitions to history
   */
  public async update(id: string, body: PrismaUpdateAlarm): Promise<Success> {
    try {
      const current = await this.alarmsRepository.findOne({ id });
      if (!current) throw new HttpException(errorMessages().alarmNotFound);

      const updated = await this.alarmsRepository.update({ id }, body);

      // Log to history table if the state has changed
      if (body.state && body.state !== current.state) {
        await this.alarmsRepository.createEvent({
          alarmId: id,
          fromState: current.state,
          toState: updated.state as any,
        });
      }

      return { success: true };
    } catch (err) {
      this.logger.error(`Update Error`, { service: 'AlarmsService' }, { err });
      throw new HttpException(errorMessages().alarmUpdateFailed);
    }
  }

  /**
   * @function findHistory - Retrieves the audit trail for a specific alarm UUID
   */
  public async findHistory(id: string): Promise<HistoryDataList> {
    const data = await this.alarmsRepository.findHistory(id);
    return { data };
  }

  /**
   * @function findOne - Fetches a single alarm by UUID
   */
  public async findOne(id: string): Promise<AlarmData> {
    const data = await this.alarmsRepository.findOne({ id });
    if (!data) throw new HttpException(errorMessages().alarmNotFound);
    return { data };
  }

  /**
   * @function findMany - Optimized pagination for PrimeReact Lazy-Loading
   */
  public async findMany(query: Query): Promise<any> {
    const options = handleAggregationOptions(query, {
      defaultSortKey: 'createdAt',
      searchFields: ['alarmName', 'clientId', 'instance'],
    });

    const { orderBy, skip, take, where, page } = options;

    const [data, total] = await Promise.all([this.alarmsRepository.findMany(where, orderBy, skip, take), this.alarmsRepository.count(where)]);

    return {
      data: data || [],
      meta: {
        total,
        page,
        limit: take,
        totalPages: Math.ceil(total / take),
      },
    };
  }

  /**
   * @function delete - Hard deletes an alarm and its associated history
   */
  public async delete(id: string): Promise<Success> {
    await this.alarmsRepository.delete({ id });
    return { success: true };
  }
}
