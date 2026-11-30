import axiosInstance from '../utils/axiosInstance';

export const evaluationApi = {
  getBySessionId: async (sessionId) => {
    const res = await axiosInstance.get(`/api/evaluation/${sessionId}`);
    return res.data;
  },
  getHistory: async () => {
    const res = await axiosInstance.get('/api/evaluation/history');
    return res.data;
  },
};
export default evaluationApi;
