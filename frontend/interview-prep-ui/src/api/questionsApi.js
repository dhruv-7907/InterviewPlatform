import axiosInstance from '../utils/axiosInstance';

export const questionsApi = {
  getAll: async (params = {}) => {
    const res = await axiosInstance.get('/api/questions', { params });
    return res.data;
  },
  getById: async (id) => {
    const res = await axiosInstance.get(`/api/questions/${id}`);
    return res.data;
  },
  create: async (data) => {
    const res = await axiosInstance.post('/api/questions', data);
    return res.data;
  },
  update: async (id, data) => {
    const res = await axiosInstance.put(`/api/questions/${id}`, data);
    return res.data;
  },
  delete: async (id) => {
    const res = await axiosInstance.delete(`/api/questions/${id}`);
    return res.data;
  },
  updateStatus: async (id, status) => {
    const res = await axiosInstance.patch(`/api/questions/${id}/status`, { status });
    return res.data;
  },
  importCsv: async (formData) => {
    const res = await axiosInstance.post('/api/questions/import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
  uploadPdf: async (formData) => {
    const res = await axiosInstance.post('/api/questions/upload-pdf', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
};
