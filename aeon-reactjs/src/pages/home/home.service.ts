/* eslint-disable prettier/prettier */
import { axios } from '../../api/axios';

const API_BASE_URL = 'http://localhost:5021/api/v2/dashboards';

export const HomeService = {
  getStats: async (range: string) => (await axios.get(`${API_BASE_URL}/stats?range=${range}`)).data?.result,

  getAlarms: async (range: string) => (await axios.get(`${API_BASE_URL}/alarms-dist?range=${range}`)).data?.result,

  getUsage: async (range: string) => (await axios.get(`${API_BASE_URL}/resource-usage?range=${range}`)).data?.result,

  getTrends: async (range: string) => (await axios.get(`${API_BASE_URL}/incident-trends?range=${range}`)).data?.result,

  getAvailability: async (range: string) => (await axios.get(`${API_BASE_URL}/availability?range=${range}`)).data?.result,

  getVolume: async (range: string) => (await axios.get(`${API_BASE_URL}/daily-volume?range=${range}`)).data?.result,
};
