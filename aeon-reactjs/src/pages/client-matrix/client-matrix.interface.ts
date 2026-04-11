export type ResourceStatus = 'Healthy' | 'Warning' | 'Critical';
export type ResourceType = 'EC2' | 'RDS' | 'ALB';
export type EnvironmentName = 'Development' | 'UAT' | 'Pre-Prod' | 'SIT' | 'Production';
export type EnvironmentType = 'EC2' | 'ECS Cluster';

export interface Resource {
  id: string;
  serverName: string;
  type: ResourceType;
  compute: string;
  storage: string;
  ipAddress: string;
  uptime: string;
  status: ResourceStatus;
  cost: number;
  metadata: Record<string, string>;
}

export interface Environment {
  id: string;
  name: EnvironmentName;
  type: EnvironmentType;
  region: string;
  upgrade_date?: string;
  release?: string;
  resources: Resource[];
}

export interface Client {
  id: string;
  name: string;
  environments: Environment[];
}

export interface ResourceRowProps {
  resource: Resource;
  onViewDetails: (resource: Resource) => void;
}

export interface EnvironmentRowProps {
  environment: Environment;
  onViewDetails: (resource: Resource) => void;
}

export interface ClientRowProps {
  client: Client;
  onViewDetails: (resource: Resource) => void;
}

export interface ResourceDetailDrawerProps {
  resource: Resource | null;
  onClose: () => void;
}
