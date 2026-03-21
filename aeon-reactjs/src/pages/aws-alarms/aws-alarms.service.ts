import { SOFT_COLORS } from './aws-alarms.config';

export const getColorForAccount = (accountId: string) => {
  const ACCOUNT_COLOR_MAP = new Map();
  let colorIndex = 0;
  if (!ACCOUNT_COLOR_MAP.has(accountId)) {
    ACCOUNT_COLOR_MAP.set(accountId, SOFT_COLORS[colorIndex % SOFT_COLORS.length]);
    colorIndex++;
  }
  return ACCOUNT_COLOR_MAP.get(accountId);
};
