import { IsString, MaxLength, IsEnum, IsOptional } from 'class-validator';
import { AlarmState, Severity, AlarmStatus } from '@prisma/client';

export class CreateAlarmDto {
  @IsString()
  @MaxLength(64)
  alarmName: string;

  @IsString()
  metricName: string;

  @IsString()
  threshold: string;

  @IsString()
  clientId: string;

  @IsString()
  awsAccountId: string;

  @IsString()
  instance: string;

  @IsEnum(Severity)
  @IsOptional()
  severity: Severity;
}

export class UpdateAlarmDto {
  @IsEnum(AlarmState)
  @IsOptional()
  state: AlarmState;

  @IsEnum(AlarmStatus)
  @IsOptional()
  status: AlarmStatus;

  @IsString()
  @IsOptional()
  threshold: string;
}
