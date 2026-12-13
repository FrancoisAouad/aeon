import { Injectable } from '@nestjs/common';
import { PrismaService } from '../lib/prisma/prisma.service.js';
import { Repository } from '../global/global.classes.js';

@Injectable()
export class ReleasesRepository extends Repository {
  constructor(private readonly prismaService: PrismaService) {
    super();
  }

  public async count(where: any): Promise<number> {
    return await this.prismaService.client.release.count({ where });
  }

  public async findMany(where: any, orderBy: any, skip: number, take: number): Promise<any[]> {
    return await this.prismaService.client.release.findMany({
      where,
      orderBy,
      skip,
      take,
    });
  }

  public async findOne(where: any): Promise<any> {
    return await this.prismaService.client.release.findUnique({ where });
  }

  public async create(data: any): Promise<any> {
    return await this.prismaService.client.release.create({ data });
  }

  public async update(where: any, data: any): Promise<any> {
    return await this.prismaService.client.release.update({ where, data });
  }

  public async delete(where: any): Promise<any> {
    return await this.prismaService.client.release.delete({ where });
  }

  public async deleteMany(where: any): Promise<any> {
    return await this.prismaService.client.release.deleteMany({ where });
  }
}
