import { Prisma, User } from '@prisma/client';
import { DefaultArgs } from '@prisma/client/runtime/library';
import { AlarmEntity, AlarmData, AlarmDataList, AlarmInterface, PrismaUpdateAlarm } from '../alarms/alarms.interfaces';
import { AlarmOrderByOptions } from '../alarms/alarms.types';

/**
 * @type ObjectValue - Default value type used to generalize the lower level types
 */
export type ObjectValue = number | boolean | string | object;

/**
 * @type PrismaEntity - General Prisma type used in the abstract classes
 */
export type PrismaEntity = AlarmEntity | User;

/**
 * @type PrismaDataUpdateOptions - General type for arguments used in repository update methods
 */
export type PrismaDataUpdateOptions = Prisma.AlarmUpdateInput | Prisma.UserUpdateInput;

/**
 * @type WhereOptions - Options used to query in the findUnique prisma method
 */
export type WhereOptions = Prisma.AlarmWhereUniqueInput | Prisma.UserWhereUniqueInput;

/**
 * @type ListWhereOptions - Broad options used for findMany and deleteMany
 */
export type ListWhereOptions = Prisma.AlarmWhereInput | Prisma.UserWhereInput;

/**
 * @type SelectOptions - General options that can be used in selecting and projecting fields
 */
export type SelectOptions = Prisma.AlarmSelect<DefaultArgs> | Prisma.UserSelect<DefaultArgs>;

/**
 * @type DataOptions - Options to be passed in arguments to create an entity
 */
export type DataOptions = Prisma.AlarmCreateInput | Prisma.UserCreateInput;

/**
 * @type OrderByOptions - Options to be used for sorting in the repository classes
 */
export type OrderByOptions = AlarmOrderByOptions | Prisma.UserOrderByWithRelationInput;

/**
 * @type EntityData - Used as return type when returning a single document in service classes
 */
export type EntityData = AlarmData;

/**
 * @type EntityDataList - Used as return type when returning a list of documents in service classes
 */
export type EntityDataList = AlarmDataList;

/**
 * @type UpdateEntityData - Used as type service classes when updating data
 */
export type UpdateEntityData = PrismaUpdateAlarm | Prisma.UserUpdateInput;

/**
 * @type CreateEntityData - Used as type in create method in service classes
 */
export type CreateEntityData = AlarmInterface | Prisma.UserCreateInput;

/**
 * @type FindOneArgs - Arguments for findOne service method
 */
export type FindOneArgs = { where: WhereOptions; select?: SelectOptions };

/**
 * @type FindManyArgs - Arguments for findMany service method
 */
export type FindManyArgs = { where?: ListWhereOptions; orderBy?: OrderByOptions; skip?: number; take?: number };
