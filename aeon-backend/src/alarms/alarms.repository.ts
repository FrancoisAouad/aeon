import { Injectable } from '@nestjs/common';
import { Logger } from '../global/logger/logger';
import { PrismaService } from '../lib/prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { DefaultArgs } from '@prisma/client/runtime/library';
import { AlarmEntity, AlarmEventEntity } from './alarms.interfaces';
import { Repository } from '../global/global.classes';
import { AlarmOrderByOptions } from './alarms.types';

@Injectable()
export class AlarmsRepository extends Repository {
  public constructor(private readonly prismaService: PrismaService, private readonly logger: Logger) {
    super();
  }

  /**
   * @function findOne - Returns a single alarm record
   */
  public async findOne(whereOptions: Prisma.AlarmWhereUniqueInput, selectOptions?: Prisma.AlarmSelect<DefaultArgs>): Promise<AlarmEntity | null> {
    return await this.prismaService.alarm.findUnique({ where: whereOptions, select: selectOptions });
  }

  /**
   * @function create - Creates a new alarm record
   */
  public async create(data: Prisma.AlarmCreateInput): Promise<AlarmEntity> {
    return this.prismaService.alarm.create({ data });
  }

  /**
   * @function update - Updates an existing alarm record
   */
  public async update(whereOptions: Prisma.AlarmWhereUniqueInput, data: Prisma.AlarmUpdateInput): Promise<AlarmEntity> {
    return await this.prismaService.alarm.update({ where: whereOptions, data });
  }

  /**
   * @function findMany - Returns paginated list of alarms
   */
  public async findMany(
    whereOptions: Prisma.AlarmWhereInput,
    orderByOptions: AlarmOrderByOptions,
    skip: number,
    take: number,
  ): Promise<AlarmEntity[]> {
    return await this.prismaService.alarm.findMany({ where: whereOptions, orderBy: orderByOptions, skip, take });
  }

  /**
   * @function delete - Removes an alarm and cascades to history
   */
  public async delete(whereOptions: Prisma.AlarmWhereUniqueInput): Promise<AlarmEntity> {
    return await this.prismaService.alarm.delete({ where: whereOptions });
  }

  /**
   * @function deleteMany - Bulk remove alarms based on criteria
   */
  public async deleteMany(whereOptions: Prisma.AlarmWhereInput): Promise<Prisma.BatchPayload> {
    return await this.prismaService.alarm.deleteMany({ where: whereOptions });
  }

  /**
   * @function createEvent - Logs a state change event in the history table
   */
  public async createEvent(data: Prisma.AlarmEventUncheckedCreateInput): Promise<AlarmEventEntity> {
    return await this.prismaService.alarmEvent.create({ data });
  }

  /**
   * @function findHistory - Retrieves all state changes for a specific alarm
   */
  public async findHistory(alarmId: string): Promise<AlarmEventEntity[]> {
    return await this.prismaService.alarmEvent.findMany({
      where: { alarmId },
      orderBy: { timestamp: 'desc' },
    });
  }
}
