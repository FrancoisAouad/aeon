import { IsString, MaxLength, IsEnum, IsOptional, IsNumberString } from 'class-validator';
import { AlarmState, Severity, AlarmStatus } from '../lib/prisma/prisma-types.js';
import { ApiPropertyOptional } from '@nestjs/swagger';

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
  tenantId: string;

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

export class PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Page number', example: 1 })
  @IsOptional()
  @IsNumberString()
  page?: string;

  @ApiPropertyOptional({ description: 'Number of records per page', example: 10 })
  @IsOptional()
  @IsNumberString()
  limit?: string;

  @ApiPropertyOptional({ description: 'Search term for alarm name, client, or instance' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ description: 'Field to sort by', example: 'createdAt' })
  @IsOptional()
  @IsString()
  sortBy?: string;

  @ApiPropertyOptional({ description: 'Sort direction', enum: ['asc', 'desc'], example: 'desc' })
  @IsOptional()
  @IsString()
  sort?: 'asc' | 'desc';

  @ApiPropertyOptional({ description: 'JSON string for advanced filtering', example: '{"severity": "CRITICAL"}' })
  @IsOptional()
  @IsString()
  filter?: string;
}
