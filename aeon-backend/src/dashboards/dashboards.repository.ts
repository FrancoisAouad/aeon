import { Injectable } from '@nestjs/common';
import { PrismaService } from '../lib/prisma/prisma.service';
import { Repository } from '../global/global.classes';

@Injectable()
export class ProductsRepository extends Repository {
  constructor(private readonly prismaService: PrismaService) {
    super();
  }

  public async count(where: any): Promise<number> {
    return await this.prismaService.product.count({ where });
  }

  public async findMany(where: any, orderBy: any, skip: number, take: number) {
    return await this.prismaService.product.findMany({
      where,
      orderBy,
      skip,
      take,
      include: { releases: true },
    });
  }

  public async findOne(where: any) {
    return await this.prismaService.product.findUnique({
      where,
      include: { releases: true },
    });
  }

  public async create(data: any) {
    const { releases, ...productData } = data;
    return await this.prismaService.product.create({
      data: {
        ...productData,
        releases: releases ? { create: releases } : undefined,
      },
    });
  }

  public async update(where: any, data: any) {
    return await this.prismaService.product.update({ where, data });
  }

  public async delete(where: any) {
    return await this.prismaService.product.delete({ where });
  }

  public async deleteMany(where: any) {
    return await this.prismaService.product.deleteMany({ where });
  }
}
