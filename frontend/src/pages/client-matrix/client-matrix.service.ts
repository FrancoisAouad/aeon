import { api } from '../../providers/api-client';

interface GetAllParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sort?: 'asc' | 'desc';
}

export const ClientsService = {
  async getAll(params?: GetAllParams) {
    const { data } = await api.get('/clients', { params });
    return data.result ?? data;
  },

  async getOne(id: string) {
    const { data } = await api.get(`/clients/${id}`);
    return data.result ?? data;
  },
};
