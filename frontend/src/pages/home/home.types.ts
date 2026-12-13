export interface DashboardStats {
  activeIncidents: number;
  totalResources: number;
  criticalAlarms: number;
  inventoryValue: number;
}

export interface AlarmDistribution {
  id: string;
  label: string;
  value: number;
  color: string;
}

export interface ResourceUsage {
  resource: string;
  tasks: number;
  cost: number;
  [key: string]: string | number;
}

export interface TrendSeries {
  id: string;
  data: Array<{ x: string; y: number }>;
}

export interface AvailabilityEntry {
  service: string;
  availability: number;
  [key: string]: string | number;
}

export interface VolumeEntry {
  day: string;
  count: number;
  warnings: number;
  [key: string]: string | number;
}

export interface DashboardData {
  stats: DashboardStats;
  alarms: AlarmDistribution[];
  usage: ResourceUsage[];
  trends: TrendSeries[];
  availability: AvailabilityEntry[];
  volume: VolumeEntry[];
}
