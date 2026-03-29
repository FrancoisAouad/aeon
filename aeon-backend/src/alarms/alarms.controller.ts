import { Controller, Post, Body, Get, UseInterceptors, Delete, Param, Patch, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam, ApiOkResponse } from '@nestjs/swagger';
import { CreateAlarmDto, UpdateAlarmDto, PaginationQueryDto } from './alarms.dto'; // Import the new DTO
import { GlobalInterceptor } from '../global/global.interceptor';
import { AlarmsService } from './alarms.service';
import { LoggerInterceptor } from '../global/logger/logger.interceptor';

@ApiTags('Alarms')
@Controller('alarms')
@UseInterceptors(GlobalInterceptor, LoggerInterceptor)
export class AlarmsController {
  public constructor(private readonly alarmsService: AlarmsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new infrastructure alarm' })
  create(@Body() body: CreateAlarmDto) {
    return this.alarmsService.create(body);
  }

  @Get()
  @ApiOperation({ summary: 'Retrieve paginated alarms with filtering and search' })
  findMany(@Query() query: PaginationQueryDto) {
    return this.alarmsService.findMany(query as any);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get details of a specific alarm' })
  @ApiParam({ name: 'id', description: 'The UUID of the alarm', type: 'string' })
  findOne(@Param('id') id: string) {
    return this.alarmsService.findOne(id);
  }

  @Get(':id/history')
  @ApiOperation({ summary: 'Get the state change history for an alarm' })
  @ApiParam({ name: 'id', description: 'The UUID of the alarm', type: 'string' })
  findHistory(@Param('id') id: string) {
    return this.alarmsService.findHistory(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update alarm configuration or manually trigger state' })
  @ApiParam({ name: 'id', description: 'The UUID of the alarm', type: 'string' })
  update(@Param('id') id: string, @Body() body: UpdateAlarmDto) {
    return this.alarmsService.update(id, body);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Permanently remove an alarm and its history' })
  @ApiParam({ name: 'id', description: 'The UUID of the alarm', type: 'string' })
  delete(@Param('id') id: string) {
    return this.alarmsService.delete(id);
  }
}
