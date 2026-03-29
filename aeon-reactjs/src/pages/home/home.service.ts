/* eslint-disable prettier/prettier */
import { axios } from '../../api/axios';

const API_BASE_URL = 'http://localhost:5021/api/v2/dashboards';

export const HomeService = {
  getStats: async () => (await axios.get(`${API_BASE_URL}/stats`)).data?.result,
  getAlarms: async () => (await axios.get(`${API_BASE_URL}/alarms-dist`)).data?.result,
  getUsage: async () => (await axios.get(`${API_BASE_URL}/resource-usage`)).data?.result,
  getTrends: async () => (await axios.get(`${API_BASE_URL}/incident-trends`)).data?.result,
  getAvailability: async () => (await axios.get(`${API_BASE_URL}/availability`)).data?.result,
  getVolume: async () => (await axios.get(`${API_BASE_URL}/daily-volume`)).data?.result,
};
