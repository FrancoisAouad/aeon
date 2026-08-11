import { Controller, Post, Body, Get, Patch, Delete, Param, Query, UseInterceptors } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam, ApiOkResponse } from '@nestjs/swagger';
import { InventoriesService } from './inventories.service.js';
import { CreateInventoryDto, DeleteManyInventoriesDto, UpdateInventoryDto } from './inventories.dto.js';
import { PaginationQueryDto } from '../global/global.dto.js'; // Or wherever you saved it
import { GlobalInterceptor } from '../global/global.interceptor.js';
import { LoggerInterceptor } from '../global/logger/logger.interceptor.js';

@ApiTags('Inventory')
@Controller('inventories')
@UseInterceptors(GlobalInterceptor, LoggerInterceptor)
export class InventoriesController {
  constructor(private readonly inventoryService: InventoriesService) {}

  @Post()
  @ApiOperation({ summary: 'Add a new item to inventory' })
  create(@Body() body: CreateInventoryDto) {
    return this.inventoryService.create(body);
  }

  @Get()
  @ApiOperation({ summary: 'Get paginated inventory list' })
  findMany(@Query() query: PaginationQueryDto) {
    return this.inventoryService.findMany(query as any);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single inventory item by ID' })
  @ApiParam({ name: 'id', description: 'Item UUID' })
  findOne(@Param('id') id: string) {
    return this.inventoryService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an inventory item' })
  @ApiParam({ name: 'id', description: 'Item UUID' })
  update(@Param('id') id: string, @Body() body: UpdateInventoryDto) {
    return this.inventoryService.update(id, body);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Remove an item from inventory' })
  @ApiParam({ name: 'id', description: 'Item UUID' })
  delete(@Param('id') id: string) {
    return this.inventoryService.delete(id);
  }

  @Delete()
  @ApiOperation({ summary: 'Bulk remove items from inventory' })
  @ApiOkResponse({ description: 'Returns success true if items were removed' })
  deleteMany(@Body() body: DeleteManyInventoriesDto) {
    return this.inventoryService.deleteMany(body);
  }
}
