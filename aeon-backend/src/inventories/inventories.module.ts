import { Module } from '@nestjs/common';
import { InventoriesService } from './inventories.service';
import { InventoriesController } from './inventories.controller';
import { InventoriesRepository } from './inventories.repository';

/**
 * @module InventoriesModule
 * @description Manages the lifecycle and dependency injection for the
 * Aeon Inventory Management system.
 */
@Module({
  controllers: [InventoriesController],
  providers: [InventoriesService, InventoriesRepository],
  exports: [InventoriesService],
})
export class InventoriesModule {}
