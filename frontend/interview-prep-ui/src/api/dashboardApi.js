import axiosInstance from '../utils/axiosInstance';

export const dashboardApi = {
  getSummary: async () => {
    const res = await axiosInstance.get('/api/dashboard/summary');
    return res.data;
  },
  getWeekly: async () => {
    const res = await axiosInstance.get('/api/dashboard/weekly');
    return res.data;
  },
  getProgress: async () => {
    const res = await axiosInstance.get('/api/dashboard/progress');
    return res.data;
  },
};
