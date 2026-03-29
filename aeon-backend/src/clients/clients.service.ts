import { Injectable } from '@nestjs/common';
import { ClientsRepository } from './clients.repository';
import { Service } from '../global/global.classes';

@Injectable()
export class ClientsService extends Service {
  constructor(private readonly repository: ClientsRepository) {
    super();
  }

  public async findMany(query: any): Promise<any> {
    const { page = 1, limit = 10, search = '', productId } = query;
    const skip = (Number(page) - 1) * Number(limit);
    const take = Number(limit);

    const where: any = {};

    if (search) {
      where.name = { contains: search, mode: 'insensitive' };
    }

    // THE FIX: Filter clients who have an environment with this productId
    if (productId) {
      where.environments = {
        some: {
          productId: productId,
        },
      };
    }

    const orderBy = { createdAt: 'desc' };

    const [data, total] = await Promise.all([this.repository.findMany(where, orderBy, skip, take), this.repository.count(where)]);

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
    return await this.repository.findOne({ id });
  }

  async create(data: any) {
    return await this.repository.create(data);
  }

  async update(id: string, data: any) {
    return await this.repository.update({ id }, data);
  }

  async delete(id: string) {
    return await this.repository.delete({ id });
  }
}
