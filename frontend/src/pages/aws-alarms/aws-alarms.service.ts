import { api } from '../../providers/api-client';

// ─── Types ────────────────────────────────────────────────────────────────────
interface GetAllParams {
  page: number;
  limit: number;
  search?: string;
  sortBy?: string;
  sort?: 'asc' | 'desc';
}

interface AlarmPayload {
  alarmName: string;
  metricName: string;
  threshold: string;
  awsAccountId: string;
  instance: string;
  state?: string;
  severity?: string;
  clientId: string;
}

// ─── Service ──────────────────────────────────────────────────────────────────
export const AlarmsService = {
  async getAll(params: GetAllParams) {
    const { data } = await api.get('/alarms', { params });
    return data.result;
  },

  async getOne(id: string) {
    const { data } = await api.get(`/alarms/${id}`);
    return data.result;
  },

  async create(payload: AlarmPayload) {
    const { data } = await api.post('/alarms', payload);
    return data;
  },

  async update(id: string, payload: Partial<AlarmPayload>) {
    const { data } = await api.patch(`/alarms/${id}`, payload);
    return data;
  },

  async delete(id: string) {
    const { data } = await api.delete(`/alarms/${id}`);
    return data;
  },

  async getHistory(id: string) {
    const { data } = await api.get(`/alarms/${id}/history`);
    return data.result;
  },
};
