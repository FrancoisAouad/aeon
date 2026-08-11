import { Module } from '@nestjs/common';
import { InventoriesService } from './inventories.service.js';
import { InventoriesController } from './inventories.controller.js';
import { InventoriesRepository } from './inventories.repository.js';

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
