import { AlarmData } from '../../global/global.interfaces';

export const ACCOUNT_NAME_MAP: Record<string, string> = {
  '123456789012': 'Production',
  '987654321098': 'Development',
  '112233445566': 'Staging',
};

export const SOFT_COLORS = [
  { name: 'Baby Blue', severity: 'info', hex: '#A8DDFD' },
  { name: 'Soft Purple', severity: 'warning', hex: '#D2B9F4' },
  { name: 'Soft Pink', severity: 'success', hex: '#FFC8DD' },
  { name: 'Soft Teal', severity: 'info', hex: '#A0E6C5' },
];
