import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { DefaultArgs } from '@prisma/client/runtime/library';
import { PrismaService } from '../lib/prisma/prisma.service';
import { Logger } from '../global/logger/logger';
import { AlarmEntity, AlarmEventEntity } from './alarms.interfaces';
import { Repository } from '../global/global.classes';

@Injectable()
export class AlarmsRepository extends Repository {
  constructor(private readonly prismaService: PrismaService, private readonly logger: Logger) {
    super();
  }

  public async count(where: Prisma.AlarmWhereInput): Promise<number> {
    return await this.prismaService.alarm.count({ where });
  }

  public async findOne(whereOptions: Prisma.AlarmWhereUniqueInput, selectOptions?: Prisma.AlarmSelect<DefaultArgs>): Promise<AlarmEntity | null> {
    return await this.prismaService.alarm.findUnique({
      where: whereOptions,
      select: selectOptions,
    });
  }

  public async create(data: Prisma.AlarmCreateInput): Promise<AlarmEntity> {
    return await this.prismaService.alarm.create({ data });
  }

  public async update(whereOptions: Prisma.AlarmWhereUniqueInput, data: Prisma.AlarmUpdateInput): Promise<AlarmEntity> {
    return await this.prismaService.alarm.update({ where: whereOptions, data });
  }

  public async delete(whereOptions: Prisma.AlarmWhereUniqueInput): Promise<AlarmEntity> {
    return await this.prismaService.alarm.delete({ where: whereOptions });
  }

  public async findMany(
    whereOptions: Prisma.AlarmWhereInput,
    orderByOptions: Prisma.AlarmOrderByWithRelationInput,
    skip: number,
    take: number,
  ): Promise<AlarmEntity[]> {
    return await this.prismaService.alarm.findMany({
      where: whereOptions,
      orderBy: orderByOptions,
      skip,
      take,
    });
  }

  public async deleteMany(whereOptions: Prisma.AlarmWhereInput): Promise<Prisma.BatchPayload> {
    return await this.prismaService.alarm.deleteMany({ where: whereOptions });
  }

  public async createEvent(data: Prisma.AlarmEventUncheckedCreateInput): Promise<AlarmEventEntity> {
    return await this.prismaService.alarmEvent.create({ data });
  }

  public async findHistory(alarmId: string): Promise<AlarmEventEntity[]> {
    return await this.prismaService.alarmEvent.findMany({
      where: { alarmId },
      orderBy: { timestamp: 'desc' },
    });
  }
}
