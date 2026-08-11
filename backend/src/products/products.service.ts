import { Injectable, NotFoundException } from '@nestjs/common';
import { ProductsRepository } from './products.repository.js';
import { CreateProductDto, UpdateProductDto } from './products.dto.js';
import { Query, Success } from '../global/global.interfaces.js';
import { handleAggregationOptions } from '../utils/common-utils.js';

@Injectable()
export class ProductsService {
  constructor(private readonly repository: ProductsRepository) {}

  async create(dto: CreateProductDto): Promise<Success> {
    await this.repository.create(dto);
    return { success: true };
  }

  async findMany(query: Query) {
    const options = handleAggregationOptions(query, {
      defaultSortKey: 'name',
      searchFields: ['name', 'version'],
      maxLimit: 100,
    });

    const { where, orderBy, skip, take, page } = options;
    const hasFilters = Object.keys(where).length > 0;

    let data: any[];
    let total: number;

    if (hasFilters) {
      [data, total] = await Promise.all([this.repository.findMany(where, orderBy, skip, take), this.repository.count(where)]);
    } else {
      [data, total] = await Promise.all([this.repository.findMany(where, orderBy, skip, take), this.repository.estimatedCount('Product')]);
    }

    return {
      data,
      meta: {
        total,
        page,
        limit: take,
        totalPages: Math.ceil(total / take),
      },
    };
  }

  async findOne(id: string) {
    const product = await this.repository.findOne({ id });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async update(id: string, dto: UpdateProductDto): Promise<Success> {
    await this.repository.update({ id }, dto);
    return { success: true };
  }

  async delete(id: string): Promise<Success> {
    await this.repository.delete({ id });
    return { success: true };
  }
}
