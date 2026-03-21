export const ALARM_DISTRIBUTION_DATA = [
  { id: 'ALARM', label: 'ALARM', value: 125, color: '#dc3545' },
  { id: 'OK', label: 'OK', value: 380, color: '#28a745' },
  { id: 'INSUFFICIENT', label: 'INSUFFICIENT_DATA', value: 75, color: '#ffc107' },
  { id: 'MAINTENANCE', label: 'MAINTENANCE', value: 35, color: '#007bff' },
  { id: 'DISABLED', label: 'DISABLED', value: 15, color: '#6c757d' },
];

export const RESOURCE_USAGE_DATA = [
  { resource: 'ECS', tasks: 160, cost: 4000 },
  { resource: 'RDS', tasks: 145, cost: 6500 },
  { resource: 'Lambda', tasks: 290, cost: 1500 },
  { resource: 'EC2', tasks: 175, cost: 7800 },
  { resource: 'S3', tasks: 50, cost: 800 },
  { resource: 'DynamoDB', tasks: 95, cost: 2100 },
  { resource: 'EKS', tasks: 110, cost: 9500 },
  { resource: 'Sagemaker', tasks: 20, cost: 12000 },
];

export const INCIDENT_TREND_DATA = [
  {
    id: 'Critical Incidents',
    data: [
      { x: 'Week 1', y: 45 },
      { x: 'Week 2', y: 82 },
      { x: 'Week 3', y: 56 },
      { x: 'Week 4', y: 120 },
      { x: 'Week 5', y: 75 },
      { x: 'Week 6', y: 95 },
      { x: 'Week 7', y: 68 },
      { x: 'Week 8', y: 110 },
      { x: 'Week 9', y: 40 },
      { x: 'Week 10', y: 70 },
      { x: 'Week 11', y: 88 },
      { x: 'Week 12', y: 62 },
    ],
  },
  {
    id: 'Warning Incidents',
    data: [
      { x: 'Week 1', y: 80 },
      { x: 'Week 2', y: 120 },
      { x: 'Week 3', y: 110 },
      { x: 'Week 4', y: 150 },
      { x: 'Week 5', y: 105 },
      { x: 'Week 6', y: 135 },
      { x: 'Week 7', y: 98 },
      { x: 'Week 8', y: 160 },
      { x: 'Week 9', y: 85 },
      { x: 'Week 10', y: 100 },
      { x: 'Week 11', y: 118 },
      { x: 'Week 12', y: 92 },
    ],
  },
];

export const SERVICE_AVAILABILITY_DATA = [
  { service: 'API Gateway', availability: 99.985 },
  { service: 'Auth Service', availability: 99.851 },
  { service: 'Database Main', availability: 99.992 },
  { service: 'External Integrations', availability: 99.507 },
  { service: 'Queue Service (SQS)', availability: 99.998 },
  { service: 'Notifications API', availability: 99.91 },
  { service: 'Data Processing', availability: 99.65 },
  { service: 'CDN/Cache', availability: 99.999 },
];

export const DAILY_INCIDENT_VOLUME = [
  { day: 'Sun', count: 12, warnings: 3 },
  { day: 'Mon', count: 48, warnings: 15 },
  { day: 'Tue', count: 35, warnings: 18 },
  { day: 'Wed', count: 44, warnings: 13 },
  { day: 'Thu', count: 62, warnings: 20 },
  { day: 'Fri', count: 29, warnings: 16 },
  { day: 'Sat', count: 15, warnings: 8 },
];
