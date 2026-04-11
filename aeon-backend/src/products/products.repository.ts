import { Injectable } from '@nestjs/common';
import { PrismaService } from '../lib/prisma/prisma.service';
import { Repository } from '../global/global.classes';

@Injectable()
export class ProductsRepository extends Repository {
  constructor(private readonly prismaService: PrismaService) {
    super();
  }

  public async count(where: any): Promise<number> {
    return this.prismaService.product.count({ where });
  }

  public async findMany(where: any, orderBy: any, skip: number, take: number) {
    return this.prismaService.product.findMany({
      where,
      orderBy,
      skip,
      take,
      select: {
        id: true,
        name: true,
        version: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            releases: true,
            environments: true,
          },
        },
      },
    });
  }

  public async findOne(where: any) {
    return this.prismaService.product.findUnique({
      where,
      include: { releases: true },
    });
  }

  public async create(data: any) {
    const { releases, ...productData } = data;
    return this.prismaService.product.create({
      data: {
        ...productData,
        releases: releases ? { create: releases } : undefined,
      },
    });
  }

  public async update(where: any, data: any) {
    return this.prismaService.product.update({ where, data });
  }

  public async delete(where: any) {
    return this.prismaService.product.delete({ where });
  }

  public async deleteMany(where: any) {
    return this.prismaService.product.deleteMany({ where });
  }

  public async estimatedCount(tableName: string): Promise<number> {
    const result = await this.prismaService.$queryRaw<any[]>`
    SELECT reltuples::bigint AS estimate
    FROM pg_class
    WHERE relname = ${tableName}
  `;
    return Number(result[0]?.estimate || 0);
  }
}
