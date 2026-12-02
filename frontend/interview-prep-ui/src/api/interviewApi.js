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

  transcribeAudio: async (audioBlob, mimeType, questionText = '', category = '', roughTranscript = '') => {
    const ext = mimeType?.includes('mp4')
      ? 'mp4'
      : mimeType?.includes('ogg')
      ? 'ogg'
      : 'webm';
    const formData = new FormData();
    formData.append('audio', audioBlob, `answer.${ext}`);
    if (questionText) formData.append('questionText', questionText);
    if (category) formData.append('category', category);
    if (roughTranscript) formData.append('roughTranscript', roughTranscript);

    const res = await axiosInstance.post('/api/interview/transcribe', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 8000,
    });
    return res.data;
  },
};
