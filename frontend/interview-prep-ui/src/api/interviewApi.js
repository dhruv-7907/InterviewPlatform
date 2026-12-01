import axiosInstance from '../utils/axiosInstance';

export const interviewApi = {
  startSession: async (sessionType = 'Morning', categoryOrCategories = null, practiceStatuses = null) => {
    let payload = { sessionType };
    if (Array.isArray(categoryOrCategories)) {
      payload.categories = categoryOrCategories;
      payload.category = categoryOrCategories.length === 1 ? categoryOrCategories[0] : null;
    } else if (typeof categoryOrCategories === 'string' && categoryOrCategories !== 'All Categories') {
      payload.category = categoryOrCategories;
      payload.categories = [categoryOrCategories];
    }
    if (Array.isArray(practiceStatuses) && practiceStatuses.length > 0) {
      payload.practiceStatuses = practiceStatuses;
    }
    const res = await axiosInstance.post('/api/interview/start', payload);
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
