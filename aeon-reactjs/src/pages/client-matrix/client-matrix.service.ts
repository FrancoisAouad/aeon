import { axios } from '../../api/axios';

const API_BASE_URL = 'http://localhost:5021/api/v2/clients';

export const ClientsService = {
  /**
   * Fetches paginated clients including nested environments and resources
   */
  getAll: async (params?: any) => {
    const response = await axios.get(API_BASE_URL, { params });

    return response.data.result || response.data;
  },

  /**
   * Fetches a single client with full nested tree
   */
  getOne: async (id: string) => {
    const response = await axios.get(`${API_BASE_URL}/${id}`);

    return response.data.result || response.data;
  },
};
