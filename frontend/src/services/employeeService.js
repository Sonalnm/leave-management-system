import api from './api';

export const employeeService = {
  getProfile: async () => {
    const { data } = await api.get('/employees/profile');
    return data;
  },
  updateProfile: async (payload) => {
    const { data } = await api.put('/employees/profile', payload);
    return data;
  },
  getLeaveBalance: async () => {
    const { data } = await api.get('/employees/leave-balance');
    return data;
  },
};
