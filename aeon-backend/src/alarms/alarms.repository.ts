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
    return this.prismaService.alarm.count({ where });
  }

  public async findOne(whereOptions: Prisma.AlarmWhereUniqueInput, selectOptions?: Prisma.AlarmSelect<DefaultArgs>): Promise<AlarmEntity | null> {
    return this.prismaService.alarm.findUnique({
      where: whereOptions,
      select: selectOptions,
    });
  }

  public async create(data: Prisma.AlarmCreateInput): Promise<AlarmEntity> {
    return this.prismaService.alarm.create({ data });
  }

  public async update(whereOptions: Prisma.AlarmWhereUniqueInput, data: Prisma.AlarmUpdateInput): Promise<AlarmEntity> {
    return this.prismaService.alarm.update({ where: whereOptions, data });
  }

  public async delete(whereOptions: Prisma.AlarmWhereUniqueInput): Promise<AlarmEntity> {
    return this.prismaService.alarm.delete({ where: whereOptions });
  }

  public async findMany(
    whereOptions: Prisma.AlarmWhereInput,
    orderByOptions: Prisma.AlarmOrderByWithRelationInput,
    skip: number,
    take: number,
  ): Promise<AlarmEntity[]> {
    return this.prismaService.alarm.findMany({
      where: whereOptions,
      orderBy: orderByOptions,
      skip,
      take,
    });
  }

  public async findManyWithCount(
    where: Prisma.AlarmWhereInput,
    orderBy: Prisma.AlarmOrderByWithRelationInput,
    skip: number,
    take: number,
  ): Promise<[AlarmEntity[], number]> {
    return this.prismaService.$transaction([
      this.prismaService.alarm.findMany({
        where,
        orderBy,
        skip,
        take,
        select: {
          id: true,
          alarmName: true,
          metricName: true,
          threshold: true,
          awsAccountId: true,
          instance: true,
          state: true,
          tenantId: true,
          severity: true,
          status: true,
          lastUpdated: true,
          createdAt: true,
          clientId: true,
          client: { select: { id: true, name: true } },
        },
      }),
      this.prismaService.alarm.count({ where }),
    ]);
  }

  public async deleteMany(whereOptions: Prisma.AlarmWhereInput): Promise<Prisma.BatchPayload> {
    return this.prismaService.alarm.deleteMany({ where: whereOptions });
  }

  public async createEvent(data: Prisma.AlarmEventUncheckedCreateInput): Promise<AlarmEventEntity> {
    return this.prismaService.alarmEvent.create({ data });
  }

  public async findHistory(alarmId: string): Promise<AlarmEventEntity[]> {
    return this.prismaService.alarmEvent.findMany({
      where: { alarmId },
      orderBy: { timestamp: 'desc' },
    });
  }

  public async transaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return this.prismaService.$transaction(fn);
  }

  /**
   * Fast estimated count for unfiltered queries — uses PostgreSQL stats instead of COUNT(*)
   * Accurate within ~5% for tables with regular autovacuum
   */
  public async estimatedCount(tableName: string): Promise<number> {
    const result = await this.prismaService.$queryRaw<any[]>`
    SELECT reltuples::bigint AS estimate
    FROM pg_class
    WHERE relname = ${tableName}
  `;
    return Number(result[0]?.estimate || 0);
  }
}
