import { Prisma } from '@prisma/client';

export interface ClientEntity {
  id: string;
  name: string;
  environments?: EnvironmentEntity[];
  createdAt: Date;
  updatedAt: Date;
}

export interface EnvironmentEntity {
  id: string;
  name: string;
  type: string;
  release?: string;
  upgradeDate?: string;
  region: string;
  clientId: string;
  resources?: ResourceEntity[];
}

export interface ResourceEntity {
  id: string;
  serverName: string;
  type: string;
  compute?: string;
  storage?: string;
  ipAddress?: string;
  uptime?: string;
  status: string;
  cost: number;
  metadata?: any;
  environmentId: string;
}

export interface ClientDataList {
  data: ClientEntity[];
  meta: {
    total: number;
    page: number;
    limit: number;
  };
}
