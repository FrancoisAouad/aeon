// ─── Alarms Config ────────────────────────────────────────────────────────────

export const ACCOUNT_NAME_MAP: Record<string, string> = {
  '123456789012': 'Production',
  '987654321098': 'Development',
  '112233445566': 'Staging',
  '334455667788': 'SigmaIO-Prod',
};

export const SOFT_COLORS = [
  { bg: '#eef2ff', text: '#6366f1' },
  { bg: '#f0fdf4', text: '#10b981' },
  { bg: '#fffbeb', text: '#d97706' },
  { bg: '#fdf2f8', text: '#db2777' },
] as const;

// ── Singleton color map — persists across calls ─────────────────────────────
const accountColorMap = new Map<string, (typeof SOFT_COLORS)[number]>();

export const getColorForAccount = (accountId: string) => {
  if (!accountColorMap.has(accountId)) {
    accountColorMap.set(accountId, SOFT_COLORS[accountColorMap.size % SOFT_COLORS.length]);
  }
  return accountColorMap.get(accountId)!;
};
