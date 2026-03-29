import { Controller, Get, Post, Body, Patch, Param, Delete, Query, UseInterceptors } from '@nestjs/common';
import { ClientsService } from './clients.service';
import { ApiTags } from '@nestjs/swagger';
import { GlobalInterceptor } from 'src/global/global.interceptor';
import { LoggerInterceptor } from 'src/global/logger/logger.interceptor';

@ApiTags('Clients')
@Controller('clients')
@UseInterceptors(GlobalInterceptor, LoggerInterceptor)
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Post()
  create(@Body() createDto: any) {
    return this.clientsService.create(createDto);
  }

  @Get()
  findAll(@Query() query: any) {
    return this.clientsService.findMany(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.clientsService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateDto: any) {
    return this.clientsService.update(id, updateDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.clientsService.delete(id);
  }
}
