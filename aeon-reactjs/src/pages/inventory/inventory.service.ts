import { api } from '../../providers/api-client';

// ─── Types ────────────────────────────────────────────────────────────────────
interface GetAllParams {
  page: number;
  limit: number;
  search?: string;
  sortBy?: string;
  sort?: 'asc' | 'desc';
}

interface InventoryPayload {
  sku: string;
  name: string;
  quantity: number;
  category: string;
  unitPrice: number;
  inventoryStatus: string;
}

// ─── Service ──────────────────────────────────────────────────────────────────
export const InventoryService = {
  async getAll(params: GetAllParams) {
    const { data } = await api.get('/inventory', { params });
    return data.result;
  },

  async getOne(id: string) {
    const { data } = await api.get(`/inventory/${id}`);
    return data.result;
  },

  async create(payload: InventoryPayload) {
    const { data } = await api.post('/inventory', payload);
    return data;
  },

  async update(id: string, payload: Partial<InventoryPayload>) {
    const { data } = await api.patch(`/inventory/${id}`, payload);
    return data;
  },

  async delete(id: string) {
    const { data } = await api.delete(`/inventory/${id}`);
    return data;
  },

  async deleteBatch(ids: string[]) {
    const { data } = await api.post('/inventory/batch-delete', { ids });
    return data;
  },
};
