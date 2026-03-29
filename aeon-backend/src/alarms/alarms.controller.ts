import { Controller, Post, Body, Get, UseInterceptors, Delete, Param, Patch, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CreateAlarmDto, UpdateAlarmDto } from './alarms.dto';
import { GlobalInterceptor } from '../global/global.interceptor';
import { AlarmsService } from './alarms.service';
import { Query as QueryType } from '../global/global.interfaces';
import { LoggerInterceptor } from '../global/logger/logger.interceptor';

@ApiTags('Alarms')
@Controller('alarms')
@UseInterceptors(GlobalInterceptor, LoggerInterceptor)
export class AlarmsController {
  public constructor(private readonly alarmsService: AlarmsService) {}

  @Post()
  create(@Body() body: CreateAlarmDto) {
    return this.alarmsService.create(body);
  }

  @Get()
  findMany(@Query() query: QueryType) {
    return this.alarmsService.findMany(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.alarmsService.findOne(id);
  }

  @Get(':id/history')
  findHistory(@Param('id') id: string) {
    return this.alarmsService.findHistory(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: UpdateAlarmDto) {
    return this.alarmsService.update(id, body);
  }

  @Delete(':id')
  delete(@Param('id') id: string) {
    return this.alarmsService.delete(id);
  }
}
