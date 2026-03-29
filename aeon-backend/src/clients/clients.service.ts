import { Injectable } from '@nestjs/common';
import { ClientsRepository } from './clients.repository';
import { Service } from '../global/global.classes';

@Injectable()
export class ClientsService extends Service {
  constructor(private readonly repository: ClientsRepository) {
    super();
  }

  async findMany(query: any) {
    const { page = 1, limit = 10, search = '' } = query;
    const skip = (Number(page) - 1) * Number(limit);
    const take = Number(limit);

    const where = search ? { name: { contains: search, mode: 'insensitive' } } : {};
    const orderBy = { createdAt: 'desc' };

    const [data, total] = await Promise.all([this.repository.findMany(where, orderBy, skip, take), this.repository.count(where)]);

    return {
      data,
      meta: { total, page: Number(page), limit: Number(limit) },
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
