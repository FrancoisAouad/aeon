import { api } from '../../providers/api-client';

// ─── Service ──────────────────────────────────────────────────────────────────
export const HomeService = {
  async getStats(range: string) {
    const { data } = await api.get('dashboards/stats', { params: { range } });
    return data.result ?? data;
  },

  async getAlarms(range: string) {
    const { data } = await api.get('/dashboards/alarms-dist', { params: { range } });
    return data.result ?? data;
  },

  async getUsage(range: string) {
    const { data } = await api.get('/dashboards/resource-usage', { params: { range } });
    return data.result ?? data;
  },

  async getTrends(range: string) {
    const { data } = await api.get('/dashboards/incident-trends', { params: { range } });
    return data.result ?? data;
  },

  async getAvailability(range: string) {
    const { data } = await api.get('/dashboards/availability', { params: { range } });
    return data.result ?? data;
  },

  async getVolume(range: string) {
    const { data } = await api.get('/dashboards/daily-volume', { params: { range } });
    return data.result ?? data;
  },
};
