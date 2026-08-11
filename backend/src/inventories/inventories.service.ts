import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InventoriesRepository } from './inventories.repository.js';
import { CreateInventoryDto, DeleteManyInventoriesDto, UpdateInventoryDto } from './inventories.dto.js';
import { Logger } from '../global/logger/logger.js';
import { Query, Success } from '../global/global.interfaces.js';
import { handleAggregationOptions } from '../utils/common-utils.js';

@Injectable()
export class InventoriesService {
  constructor(private readonly logger: Logger, private readonly inventoriesRepository: InventoriesRepository) {}

  public async create(body: CreateInventoryDto): Promise<Success> {
    try {
      if (!body.inventoryStatus) {
        body.inventoryStatus = body.quantity === 0 ? 'Out of Stock' : body.quantity < 10 ? 'Low Stock' : 'In Stock';
      }

      await this.inventoriesRepository.create(body as any);
      return { success: true };
    } catch (err) {
      this.logger.error('Create Error', { service: 'InventoriesService' }, { err });
      throw new ConflictException('SKU might already exist or data is invalid.');
    }
  }

  public async findMany(query: Query): Promise<any> {
    const options = handleAggregationOptions(query, {
      defaultSortKey: 'name',
      searchFields: ['name', 'sku', 'category'],
      maxLimit: 100,
    });

    const { orderBy, skip, take, where, page } = options;
    const hasFilters = Object.keys(where).length > 0;

    let data: any[];
    let total: number;

    if (hasFilters) {
      [data, total] = await Promise.all([this.inventoriesRepository.findMany(where, orderBy, skip, take), this.inventoriesRepository.count(where)]);
    } else {
      [data, total] = await Promise.all([
        this.inventoriesRepository.findMany(where, orderBy, skip, take),
        this.inventoriesRepository.estimatedCount('Inventory'),
      ]);
    }

    return {
      data: data || [],
      meta: {
        total,
        page,
        limit: take,
        totalPages: Math.ceil(total / take),
      },
    };
  }

  public async findOne(id: string) {
    const item = await this.inventoriesRepository.findOne({ id });
    if (!item) throw new NotFoundException('Inventory item not found');
    return item;
  }

  public async update(id: string, body: UpdateInventoryDto): Promise<Success> {
    try {
      const current = await this.inventoriesRepository.findOne({ id });
      if (!current) throw new NotFoundException('Inventory item not found');

      let newStatus = body.inventoryStatus || current.inventoryStatus;
      if (body.quantity !== undefined) {
        newStatus = body.quantity === 0 ? 'Out of Stock' : body.quantity < 10 ? 'Low Stock' : 'In Stock';
      }

      await this.inventoriesRepository.update({ id }, { ...body, inventoryStatus: newStatus as string });
      return { success: true };
    } catch (err) {
      this.logger.error('Update Error', { service: 'InventoriesService' }, { err });
      throw new ConflictException('Failed to update inventory item');
    }
  }

  public async delete(id: string): Promise<Success> {
    try {
      await this.inventoriesRepository.delete({ id });
      return { success: true };
    } catch {
      throw new NotFoundException('Item not found or already deleted');
    }
  }

  public async deleteMany(body: DeleteManyInventoriesDto): Promise<Success> {
    try {
      const { ids } = body;

      const count = await this.inventoriesRepository.count({
        id: { in: ids },
      });

      if (count === 0) {
        throw new NotFoundException('No matching records found to delete');
      }

      await this.inventoriesRepository.deleteMany({
        id: { in: ids },
      });

      return { success: true };
    } catch (err) {
      if (err instanceof NotFoundException) throw err;
      this.logger.error('Bulk Delete Error', { service: 'InventoriesService' }, { err });
      throw new ConflictException('Failed to perform bulk deletion');
    }
  }
}
