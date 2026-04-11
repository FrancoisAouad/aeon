import { Injectable } from '@nestjs/common';
import { PrismaService } from '../lib/prisma/prisma.service';
import { Repository } from '../global/global.classes';

@Injectable()
export class ClientsRepository extends Repository {
  constructor(private readonly prismaService: PrismaService) {
    super();
  }

  public async count(where: any): Promise<number> {
    return this.prismaService.client.count({ where });
  }

  public async findMany(where: any, orderBy: any, skip: number, take: number): Promise<any[]> {
    const productId = where?.environments?.some?.productId;

    return this.prismaService.client.findMany({
      where,
      orderBy,
      skip,
      take,
      select: {
        id: true,
        name: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            environments: true,
            alarms: true,
            incidents: true,
          },
        },
        environments: {
          ...(productId ? { where: { productId } } : {}),
          select: {
            id: true,
            name: true,
            type: true,
            region: true,
            productId: true,
          },
          take: 10,
        },
      },
    });
  }

  public async findOne(where: any): Promise<any> {
    return this.prismaService.client.findUnique({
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
    return this.prismaService.client.create({ data });
  }

  public async update(where: any, data: any): Promise<any> {
    return this.prismaService.client.update({ where, data });
  }

  public async delete(where: any): Promise<any> {
    return this.prismaService.client.delete({ where });
  }

  public async deleteMany(where: any): Promise<any> {
    return this.prismaService.client.deleteMany({ where });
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
