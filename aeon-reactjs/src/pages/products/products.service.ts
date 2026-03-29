import { axios } from '../../api/axios';

const API_BASE_URL = 'http://localhost:5021/api/v2/products';

export const ProductService = {
  /**
   * @function getAll - Processes the Paged Response { data: [], meta: {} }
   */
  getAll: async (params: any) => {
    const response = await axios.get(API_BASE_URL, { params });
    return response.data;
  },

  /**
   * @function getOne - Processes the Raw Object Response { id, name, releases: [] }
   */
  getOne: async (id: string) => {
    const response = await axios.get(`${API_BASE_URL}/${id}`);
    return response.data;
  },

  create: async (data: any) => {
    const response = await axios.post(API_BASE_URL, data);
    return response.data;
  },

  update: async (id: string, data: any) => {
    const response = await axios.patch(`${API_BASE_URL}/${id}`, data);
    return response.data;
  },

  delete: async (id: string) => {
    const response = await axios.delete(`${API_BASE_URL}/${id}`);
    return response.data;
  },

  deleteBatch: async (ids: string[]) => {
    const response = await axios.delete(API_BASE_URL, {
      data: { ids },
    });
    return response.data;
  },
};
