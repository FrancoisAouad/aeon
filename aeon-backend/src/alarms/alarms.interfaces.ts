import { AlarmState, Severity, AlarmStatus, Prisma } from '@prisma/client';

export interface AlarmEntity {
  id: string;
  alarmName: string;
  metricName: string;
  threshold: string;
  tenantId: string;
  clientId: string;
  awsAccountId: string;
  instance: string;
  state: AlarmState;
  severity: Severity;
  status: AlarmStatus;
  lastUpdated: Date;
  createdAt: Date;
}

export interface AlarmEventEntity {
  id: string; // UUID
  alarmId: string; // UUID
  fromState: AlarmState;
  toState: AlarmState;
  timestamp: Date;
}

export interface AlarmInterface {
  alarmName: string;
  metricName: string;
  threshold: string;
  clientId: string;
  tenantId: string;
  awsAccountId: string;
  instance: string;
  severity?: Severity;
  status?: AlarmStatus;
}

export type PrismaUpdateAlarm = Prisma.AlarmUpdateInput;

export interface AlarmData {
  data: Partial<AlarmEntity> | null;
}

export interface AlarmDataList {
  data: AlarmEntity[];
}

export interface HistoryDataList {
  data: AlarmEventEntity[];
}

export interface AlarmOptions {
  orderBy?: Prisma.AlarmOrderByWithRelationInput | Prisma.AlarmOrderByWithRelationInput[];
  skip?: number;
  take?: number;
  where?: Prisma.AlarmWhereInput;
}
