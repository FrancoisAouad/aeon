/* eslint-disable prettier/prettier */
import { Controller, Get, UseInterceptors } from '@nestjs/common';
import { DashboardsService } from './dashboards.service';
import { GlobalInterceptor } from '../global/global.interceptor';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Home Dashboard')
@Controller('dashboards')
@UseInterceptors(GlobalInterceptor)
export class DashboardsController {
  constructor(private readonly dashboardService: DashboardsService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Main KPI card counters' })
  async getStats() {
    return await this.dashboardService.getKpis();
  }

  @Get('alarms-dist')
  @ApiOperation({ summary: 'Alarm Distribution Pie Chart data' })
  async getAlarms() {
    return await this.dashboardService.getAlarmDistribution();
  }

  @Get('resource-usage')
  @ApiOperation({ summary: 'Resource and Cost Bar Chart data' })
  async getUsage() {
    return await this.dashboardService.getResourceUsage();
  }

  @Get('incident-trends')
  @ApiOperation({ summary: 'Weekly Incident Line Chart data' })
  async getTrends() {
    return await this.dashboardService.getIncidentTrends();
  }

  @Get('availability')
  @ApiOperation({ summary: 'Service Availability Bar Chart data' })
  async getAvailability() {
    return await this.dashboardService.getServiceAvailability();
  }

  @Get('daily-volume')
  @ApiOperation({ summary: 'Daily Incident Volume data' })
  async getDailyVolume() {
    return await this.dashboardService.getDailyVolume();
  }
}
