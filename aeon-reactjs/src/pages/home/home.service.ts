import { api } from '../../providers/api-client';

// ─── Service ──────────────────────────────────────────────────────────────────
export const HomeService = {
  async getStats(range: string) {
    const { data } = await api.get('/dashboard/stats', { params: { range } });
    return data.result ?? data;
  },

  async getAlarms(range: string) {
    const { data } = await api.get('/dashboard/alarms', { params: { range } });
    return data.result ?? data;
  },

  async getUsage(range: string) {
    const { data } = await api.get('/dashboard/usage', { params: { range } });
    return data.result ?? data;
  },

  async getTrends(range: string) {
    const { data } = await api.get('/dashboard/trends', { params: { range } });
    return data.result ?? data;
  },

  async getAvailability(range: string) {
    const { data } = await api.get('/dashboard/availability', { params: { range } });
    return data.result ?? data;
  },

  async getVolume(range: string) {
    const { data } = await api.get('/dashboard/volume', { params: { range } });
    return data.result ?? data;
  },
};
