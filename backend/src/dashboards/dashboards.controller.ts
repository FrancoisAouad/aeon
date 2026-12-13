/* eslint-disable prettier/prettier */
import { Controller, Get, Query, UseInterceptors } from '@nestjs/common';
import { DashboardsService } from './dashboards.service.js';
import { GlobalInterceptor } from '../global/global.interceptor.js';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';

@ApiTags('Home Dashboard')
@Controller('dashboards')
@UseInterceptors(GlobalInterceptor)
export class DashboardsController {
  constructor(private readonly dashboardService: DashboardsService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Main KPI card counters' })
  @ApiQuery({ name: 'range', required: false, example: '24H' })
  async getStats(@Query('range') range = '24H') {
    return await this.dashboardService.getKpis(range);
  }

  @Get('alarms-dist')
  @ApiOperation({ summary: 'Alarm Distribution Pie Chart data' })
  @ApiQuery({ name: 'range', required: false, example: '24H' })
  async getAlarms(@Query('range') range = '24H') {
    return await this.dashboardService.getAlarmDistribution(range);
  }

  @Get('resource-usage')
  @ApiOperation({ summary: 'Resource and Cost Bar Chart data' })
  @ApiQuery({ name: 'range', required: false, example: '24H' })
  async getUsage(@Query('range') range = '24H') {
    return await this.dashboardService.getResourceUsage(range);
  }

  @Get('incident-trends')
  @ApiOperation({ summary: 'Weekly Incident Line Chart data' })
  @ApiQuery({ name: 'range', required: false, example: '24H' })
  async getTrends(@Query('range') range = '24H') {
    return await this.dashboardService.getIncidentTrends(range);
  }

  @Get('availability')
  @ApiOperation({ summary: 'Service Availability Bar Chart data' })
  @ApiQuery({ name: 'range', required: false, example: '24H' })
  async getAvailability(@Query('range') range = '24H') {
    return await this.dashboardService.getServiceAvailability(range);
  }

  @Get('daily-volume')
  @ApiOperation({ summary: 'Daily Incident Volume data' })
  @ApiQuery({ name: 'range', required: false, example: '24H' })
  async getDailyVolume(@Query('range') range = '24H') {
    return await this.dashboardService.getDailyVolume(range);
  }
}
