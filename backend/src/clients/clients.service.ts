import { Injectable } from '@nestjs/common';
import { ClientsRepository } from './clients.repository.js';
import { Service } from '../global/global.classes.js';

@Injectable()
export class ClientsService extends Service {
  constructor(private readonly repository: ClientsRepository) {
    super();
  }

  public async findMany(query: any): Promise<any> {
    const { page = 1, limit = 10, search = '', productId } = query;
    const take = Math.min(Math.max(1, Number(limit)), 100);
    const skip = (Math.max(1, Number(page)) - 1) * take;

    const where: any = {};

    if (search && search.trim().length > 0) {
      const trimmed = search.trim();
      where.name = {
        [trimmed.length < 3 ? 'startsWith' : 'contains']: trimmed,
        mode: 'insensitive',
      };
    }

    if (productId) {
      where.environments = { some: { productId } };
    }

    const orderBy = { createdAt: 'desc' };
    const hasFilters = Object.keys(where).length > 0;

    let data: any[];
    let total: number;

    if (hasFilters) {
      [data, total] = await Promise.all([this.repository.findMany(where, orderBy, skip, take), this.repository.count(where)]);
    } else {
      [data, total] = await Promise.all([this.repository.findMany(where, orderBy, skip, take), this.repository.estimatedCount('Client')]);
    }

    return {
      data: data || [],
      meta: {
        total,
        page: Number(page),
        limit: take,
        totalPages: Math.ceil(total / take),
      },
    };
  }

  async findOne(id: string) {
    return this.repository.findOne({ id });
  }

  async create(data: any) {
    return this.repository.create(data);
  }

  async update(id: string, data: any) {
    return this.repository.update({ id }, data);
  }

  async delete(id: string) {
    return this.repository.delete({ id });
  }
}
