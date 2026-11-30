import axiosInstance from '../utils/axiosInstance';

export const interviewApi = {
  startSession: async (sessionType = 'Morning', category = null) => {
    const res = await axiosInstance.post('/api/interview/start', { sessionType, category });
    return res.data;
  },

  submitAnswer: async (sessionId, sessionQuestionId, userAnswer) => {
    const res = await axiosInstance.post(`/api/interview/${sessionId}/answer`, {
      sessionQuestionId,
      userAnswer,
    });
    return res.data;
  },

  endSession: async (sessionId) => {
    const res = await axiosInstance.post(`/api/interview/${sessionId}/end`);
    return res.data;
  },

  getSessionStatus: async (sessionId) => {
    const res = await axiosInstance.get(`/api/interview/${sessionId}/status`);
    return res.data;
  },

  getHistory: async () => {
    const res = await axiosInstance.get('/api/interview/history');
    return res.data;
  },
};
