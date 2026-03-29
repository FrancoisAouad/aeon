import { Injectable } from '@nestjs/common';
import errorMessages from './alarms.errorMessages';
import { AlarmsRepository } from './alarms.repository';
import { AlarmData, AlarmDataList, AlarmInterface, PrismaUpdateAlarm, AlarmOptions, HistoryDataList } from './alarms.interfaces';
import { Logger } from '../global/logger/logger';
import { Query, Success } from '../global/global.interfaces';
import { HttpException } from '../global/exceptions/exception';
import { handleAggregationOptions } from '../utils/common-utils';

@Injectable()
export class AlarmsService {
  constructor(private readonly logger: Logger, private readonly alarmsRepository: AlarmsRepository) {}

  /**
   * @function create - Initializes a new alarm in the system
   */
  public async create(body: AlarmInterface): Promise<Success> {
    try {
      await this.alarmsRepository.create({ ...body, alarmName: body.alarmName.trim() });
      return { success: true };
    } catch (err) {
      this.logger.error(`Create Error`, { service: 'AlarmsService' }, { err });
      throw new HttpException(errorMessages().alarmAlreadyExists);
    }
  }

  /**
   * @function update - Updates configuration and logs state changes to history
   */
  public async update(id: string, body: PrismaUpdateAlarm): Promise<Success> {
    try {
      const current = await this.alarmsRepository.findOne({ id });
      if (!current) throw new HttpException(errorMessages().alarmNotFound);

      const updated = await this.alarmsRepository.update({ id }, body);

      // Orchestration: If state changed, log the event
      if (body.state && body.state !== current.state) {
        await this.alarmsRepository.createEvent({
          alarmId: id,
          fromState: current.state,
          toState: updated.state,
        });
      }

      return { success: true };
    } catch (err) {
      throw new HttpException(errorMessages().alarmUpdateFailed);
    }
  }

  /**
   * @function findHistory - Returns the audit trail for a specific alarm
   */
  public async findHistory(id: string): Promise<HistoryDataList> {
    const data = await this.alarmsRepository.findHistory(id);
    return { data };
  }

  public async findOne(id: string): Promise<AlarmData> {
    const data = await this.alarmsRepository.findOne({ id });
    if (!data) throw new HttpException(errorMessages().alarmNotFound);
    return { data };
  }

  public async findMany(query: Query): Promise<AlarmDataList> {
    const options: AlarmOptions = handleAggregationOptions(query);
    const { orderBy, skip, take, where } = options;
    const data = await this.alarmsRepository.findMany(where, orderBy, skip, take);
    return { data: data || [] };
  }

  public async delete(id: string): Promise<Success> {
    await this.alarmsRepository.delete({ id });
    return { success: true };
  }
}
