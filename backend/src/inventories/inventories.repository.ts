import { Injectable } from '@nestjs/common';
import { PrismaService } from '../lib/prisma/prisma.service.js';
import { Logger } from '../global/logger/logger.js';
import { Repository } from '../global/global.classes.js';

@Injectable()
export class InventoriesRepository extends Repository {
  constructor(private readonly prismaService: PrismaService, private readonly logger: Logger) {
    super();
  }

  /**
   * @function count - Calculates total records matching current filters
   */
  public async count(where: any): Promise<number> {
    return await this.prismaService.client.inventory.count({ where });
  }

  public async findOne(whereOptions: any, selectOptions?: any): Promise<any> {
    return await this.prismaService.client.inventory.findUnique({
      where: whereOptions,
      select: selectOptions,
    });
  }

  public async create(data: any): Promise<any> {
    return await this.prismaService.client.inventory.create({ data });
  }

  public async update(whereOptions: any, data: any): Promise<any> {
    return await this.prismaService.client.inventory.update({
      where: whereOptions,
      data,
    });
  }

  public async delete(whereOptions: any): Promise<any> {
    return await this.prismaService.client.inventory.delete({
      where: whereOptions,
    });
  }

  /**
   * @function deleteMany - IMPLEMENTED to satisfy abstract base class
   */
  public async deleteMany(whereOptions: any): Promise<any> {
    return await this.prismaService.client.inventory.deleteMany({
      where: whereOptions,
    });
  }

  public async findMany(whereOptions: any, orderByOptions: any, skip: number, take: number): Promise<any[]> {
    return await this.prismaService.client.inventory.findMany({
      where: whereOptions,
      orderBy: orderByOptions,
      skip,
      take,
    });
  }
  public async estimatedCount(tableName: string): Promise<number> {
    const result = await this.prismaService.client.$queryRaw<any[]>`
    SELECT reltuples::bigint AS estimate
    FROM pg_class
    WHERE relname = ${tableName}
  `;
    return Number(result[0]?.estimate || 0);
  }
}
