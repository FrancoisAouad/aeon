import type { ResourceStatus } from './client-matrix.interface';

interface StatusConfig {
  className: string;
  icon: string;
}

const STATUS_MAP: Record<ResourceStatus, StatusConfig> = {
  Healthy: { className: 'badge--success', icon: '●' },
  Warning: { className: 'badge--warning', icon: '▲' },
  Critical: { className: 'badge--danger', icon: '✖' },
};

export const getStatusConfig = (status: ResourceStatus): StatusConfig => STATUS_MAP[status] ?? STATUS_MAP.Healthy;

export const deriveStatus = (resources: { status: ResourceStatus }[]): ResourceStatus => {
  if (resources.some((r) => r.status === 'Critical')) return 'Critical';
  if (resources.some((r) => r.status === 'Warning')) return 'Warning';
  return 'Healthy';
};
