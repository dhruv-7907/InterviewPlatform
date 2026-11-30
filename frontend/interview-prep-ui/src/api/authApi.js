import axiosInstance from '../utils/axiosInstance';

export const authApi = {
  login: async (credentials) => {
    const res = await axiosInstance.post('/api/auth/login', credentials);
    return res.data;
  },
  register: async (data) => {
    const res = await axiosInstance.post('/api/auth/register', data);
    return res.data;
  },
};
