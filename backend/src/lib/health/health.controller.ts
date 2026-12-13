import { ApiTags } from '@nestjs/swagger';
import { Controller, Get, UseInterceptors } from '@nestjs/common';
import { HealthService } from './health.service.js';
import { GlobalInterceptor } from '../../global/global.interceptor.js';

@ApiTags('Health')
@Controller('health')
@UseInterceptors(GlobalInterceptor)
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  async getHealth() {
    return this.healthService.getHealth();
  }
}
