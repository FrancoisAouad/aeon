import { Injectable } from '@nestjs/common';
import { PrismaService } from '../lib/prisma/prisma.service';
import { Repository } from '../global/global.classes';

@Injectable()
export class ClientsRepository extends Repository {
  constructor(private readonly prismaService: PrismaService) {
    super();
  }

  public async count(where: any): Promise<number> {
    return await this.prismaService.client.count({ where });
  }

  public async findMany(where: any, orderBy: any, skip: number, take: number): Promise<any[]> {
    // Extract the productId if it was passed in the 'where' clause from the Service
    const productId = where?.environments?.some?.productId;

    return await this.prismaService.client.findMany({
      where,
      orderBy,
      skip,
      take,
      include: {
        environments: {
          // THE FIX: If a productId is being filtered, ONLY include the environments
          // that belong to this specific product.
          ...(productId ? { where: { productId } } : {}),
          include: {
            resources: true,
          },
        },
      },
    });
  }

  public async findOne(where: any): Promise<any> {
    return await this.prismaService.client.findUnique({
      where,
      include: {
        environments: {
          include: {
            resources: true,
          },
        },
      },
    });
  }

  public async create(data: any): Promise<any> {
    return await this.prismaService.client.create({ data });
  }

  public async update(where: any, data: any): Promise<any> {
    return await this.prismaService.client.update({ where, data });
  }

  public async delete(where: any): Promise<any> {
    return await this.prismaService.client.delete({ where });
  }

  public async deleteMany(where: any): Promise<any> {
    return await this.prismaService.client.deleteMany({ where });
  }
}
