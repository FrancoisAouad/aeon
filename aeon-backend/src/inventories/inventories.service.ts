import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InventoriesRepository } from './inventories.repository';
import { CreateInventoryDto, DeleteManyInventoriesDto, UpdateInventoryDto } from './inventories.dto';
import { Logger } from '../global/logger/logger';
import { Query, Success } from '../global/global.interfaces';
import { handleAggregationOptions } from '../utils/common-utils';

@Injectable()
export class InventoriesService {
  constructor(private readonly logger: Logger, private readonly inventoriesRepository: InventoriesRepository) {}

  public async create(body: CreateInventoryDto): Promise<Success> {
    try {
      // Basic logic to determine status if not provided
      if (!body.inventoryStatus) {
        body.inventoryStatus = body.quantity === 0 ? 'Out of Stock' : body.quantity < 10 ? 'Low Stock' : 'In Stock';
      }

      await this.inventoriesRepository.create(body as any);

      // FIXED: Removed 'message' to strictly match the Success interface
      return { success: true };
    } catch (err) {
      this.logger.error(`Create Error`, { service: 'InventoriesService' }, { err });
      throw new ConflictException('SKU might already exist or data is invalid.');
    }
  }

  public async findMany(query: Query): Promise<any> {
    const options = handleAggregationOptions(query, {
      defaultSortKey: 'name',
      searchFields: ['name', 'sku', 'category'],
    });

    const { orderBy, skip, take, where, page } = options;

    const [data, total] = await Promise.all([
      this.inventoriesRepository.findMany(where, orderBy, skip, take),
      this.inventoriesRepository.count(where),
    ]);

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

      // Auto-calculate status on quantity update
      let newStatus = body.inventoryStatus || current.inventoryStatus;
      if (body.quantity !== undefined) {
        newStatus = body.quantity === 0 ? 'Out of Stock' : body.quantity < 10 ? 'Low Stock' : 'In Stock';
      }

      await this.inventoriesRepository.update({ id }, { ...body, inventoryStatus: newStatus as string });

      // FIXED
      return { success: true };
    } catch (err) {
      this.logger.error(`Update Error`, { service: 'InventoriesService' }, { err });
      throw new ConflictException('Failed to update inventory item');
    }
  }

  public async delete(id: string): Promise<Success> {
    try {
      await this.inventoriesRepository.delete({ id });

      // FIXED
      return { success: true };
    } catch (err) {
      throw new NotFoundException('Item not found or already deleted');
    }
  }

  /**
   * @function deleteMany - Bulk deletes records after verifying existence
   */
  public async deleteMany(body: DeleteManyInventoriesDto): Promise<Success> {
    try {
      const { ids } = body;

      // Check if records exist
      const count = await this.inventoriesRepository.count({
        id: { in: ids },
      });

      if (count === 0) {
        throw new NotFoundException('No matching records found to delete');
      }

      // Execute bulk delete
      await this.inventoriesRepository.deleteMany({
        id: { in: ids },
      });

      return { success: true };
    } catch (err) {
      if (err instanceof NotFoundException) throw err;

      this.logger.error(`Bulk Delete Error`, { service: 'InventoriesService' }, { err });
      throw new ConflictException('Failed to perform bulk deletion');
    }
  }
}
