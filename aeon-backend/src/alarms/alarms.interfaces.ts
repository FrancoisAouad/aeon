import { AlarmState, Severity, AlarmStatus, Prisma } from '@prisma/client';

/**
 * @interface AlarmEntity - Represents the full Alarm record from the database
 */
export interface AlarmEntity {
  id: string;
  alarmName: string;
  metricName: string;
  threshold: string;
  clientId: string;
  awsAccountId: string;
  instance: string;
  state: AlarmState;
  severity: Severity;
  status: AlarmStatus;
  lastUpdated: Date;
  createdAt: Date;
}

/**
 * @interface AlarmEventEntity - Represents a single state-change event
 */
export interface AlarmEventEntity {
  id: string;
  alarmId: string;
  fromState: AlarmState;
  toState: AlarmState;
  timestamp: Date;
}

/**
 * @interface AlarmInterface - The standard input for creating an alarm
 */
export interface AlarmInterface {
  alarmName: string;
  metricName: string;
  threshold: string;
  clientId: string;
  awsAccountId: string;
  instance: string;
  severity?: Severity;
  status?: AlarmStatus;
}

/**
 * @type PrismaUpdateAlarm - Maps directly to Prisma's generated update type
 */
export type PrismaUpdateAlarm = Prisma.AlarmUpdateInput;

/**
 * @interface AlarmData - Standard wrapper for a single alarm response
 */
export interface AlarmData {
  data: Partial<AlarmEntity> | null;
}

/**
 * @interface AlarmDataList - Standard wrapper for paginated alarm lists
 */
export interface AlarmDataList {
  data: AlarmEntity[];
}

/**
 * @interface HistoryDataList - Wrapper for the alarm audit trail
 */
export interface HistoryDataList {
  data: AlarmEventEntity[];
}

/**
 * @interface AlarmOptions - Structured options for handleAggregationOptions utility
 */
export interface AlarmOptions {
  orderBy?: Prisma.AlarmOrderByWithRelationInput | Prisma.AlarmOrderByWithRelationInput[];
  skip?: number;
  take?: number;
  where?: Prisma.AlarmWhereInput;
}
