export interface EnvironmentRowProps {
  environment: Environment;
  onViewDetails: (resource: Resource) => void;
}
export interface ClientRowProps {
  client: Client;
  onViewDetails: (resource: Resource) => void;
}

export interface ResourceRowProps {
  resource: Resource;
  onViewDetails: (resource: Resource) => void;
}

export interface ResourceDetailDrawerProps {
  resource: Resource | null;
  onClose: () => void;
}
export interface Resource {
  id: string;
  serverName: string;
  type: 'EC2' | 'RDS' | 'ALB';
  compute: string; // e.g., '4 vCPU / 16GB'
  storage: string; // e.g., '500 GB (EBS)'
  ipAddress: string;
  uptime: string;
  status: 'Healthy' | 'Warning' | 'Critical';
  cost: number; // Monthly cost estimate
  metadata: Record<string, string>;
}

export interface Environment {
  id: string;
  name: 'Development' | 'UAT' | 'Pre-Prod' | 'SIT' | 'Production';
  type: 'EC2' | 'ECS Cluster';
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
