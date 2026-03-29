import { Prisma } from '@prisma/client';
import {
  PrismaDataUpdateOptions,
  OrderByOptions,
  EntityDataList,
  UpdateEntityData,
  CreateEntityData,
  DataOptions,
  WhereOptions,
  ListWhereOptions,
  SelectOptions,
  PrismaEntity,
  EntityData,
  FindManyArgs,
  FindOneArgs,
} from './global.types';

/**
 * @class Repository - Abstract class used to generalize behaviour between all repository classes
 */
export abstract class Repository {
  abstract create(data: DataOptions): Promise<PrismaEntity>;
  abstract findOne(whereOptions: WhereOptions, selectOptions?: SelectOptions): Promise<PrismaEntity>;
  abstract update(whereOptions: WhereOptions, data: PrismaDataUpdateOptions): Promise<PrismaEntity>;
  abstract delete(whereOptions: WhereOptions): Promise<PrismaEntity>;
  abstract findMany(whereOptions: ListWhereOptions, orderByOptions: OrderByOptions, skip: number, take: number): Promise<PrismaEntity[]>;
  abstract deleteMany(whereOptions: ListWhereOptions): Promise<Prisma.BatchPayload>;
}

/**
 * @class Service - Abstract class used to generalize behaviour between all service classes
 */
export abstract class Service {
  abstract create(createArgs: CreateEntityData, userId?: string): Promise<any>;
  abstract findOne(id: string): Promise<EntityData>;
  abstract update(id: string, updateArgs: UpdateEntityData): Promise<any>;
  abstract delete(id: string): Promise<any>;
  abstract findMany(query: any): Promise<EntityDataList>;
}

/**
 * @class Controller - Abstract class used to generalize behaviour between all controller classes
 */
export abstract class Controller {
  abstract findOne(id: string): Promise<any>;
  abstract update(id: string, data: any): Promise<any>;
  abstract delete(id: string): Promise<any>;
  abstract findMany(query: any): Promise<any>;
}
