import { Injectable, NotFoundException } from '@nestjs/common';
import { ReleasesRepository } from './releases.repository';
import { CreateReleaseDto, UpdateReleaseDto } from './releases.dto';
import { Query, Success } from '../global/global.interfaces';
import { handleAggregationOptions } from '../utils/common-utils';

@Injectable()
export class ReleasesService {
  constructor(private readonly repository: ReleasesRepository) {}

  async create(dto: CreateReleaseDto): Promise<Success> {
    await this.repository.create(dto);
    return { success: true };
  }

  async findMany(query: Query) {
    const options = handleAggregationOptions(query, {
      defaultSortKey: 'date',
      searchFields: ['version', 'type', 'status'],
    });

    const [data, total] = await Promise.all([
      this.repository.findMany(options.where, options.orderBy, options.skip, options.take),
      this.repository.count(options.where),
    ]);

    return {
      data,
      meta: { total, page: options.page, limit: options.take },
    };
  }

  async update(id: string, dto: UpdateReleaseDto): Promise<Success> {
    await this.repository.update({ id }, dto);
    return { success: true };
  }

  async delete(id: string): Promise<Success> {
    await this.repository.delete({ id });
    return { success: true };
  }
}
