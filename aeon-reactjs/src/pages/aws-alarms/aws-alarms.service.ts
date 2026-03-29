import { axios } from '../../api/axios';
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

const API_BASE_URL = 'http://localhost:5021/api/v2/alarms';

export const AlarmsService = {
  /**
   * @function getAll - Fetches paginated alarms
   * @param params - Contains page, limit, search, sortBy, sort, and filter
   */
  getAll: async (params: any) => {
    const response = await axios.get(API_BASE_URL, { params });
    return response.data.result; // Returns { data, meta }
  },

  getOne: async (id: string) => {
    const response = await axios.get(`${API_BASE_URL}/${id}`);
    return response.data.result;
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

  getHistory: async (id: string) => {
    const response = await axios.get(`${API_BASE_URL}/${id}/history`);
    return response.data.result;
  },
};
