import api from './api';

export const adminService = {
  getDashboard: async () => {
    const { data } = await api.get('/admin/dashboard');
    return data;
  },
  getEmployees: async (params = {}) => {
    const { data } = await api.get('/admin/employees', { params });
    return data;
  },
  getEmployeeById: async (id) => {
    const { data } = await api.get(`/admin/employees/${id}`);
    return data;
  },
  createEmployee: async (payload) => {
    const { data } = await api.post('/admin/employees', payload);
    return data;
  },
  updateEmployee: async (id, payload) => {
    const { data } = await api.put(`/admin/employees/${id}`, payload);
    return data;
  },
  toggleEmployeeStatus: async (id, isActive) => {
    const { data } = await api.patch(`/admin/employees/${id}/status`, { isActive });
    return data;
  },
  getLeaves: async (params = {}) => {
    const { data } = await api.get('/admin/leaves', { params });
    return data;
  },
  approveLeave: async (id, adminRemarks = '') => {
    const { data } = await api.patch(`/admin/leaves/${id}/approve`, { adminRemarks });
    return data;
  },
  rejectLeave: async (id, adminRemarks) => {
    const { data } = await api.patch(`/admin/leaves/${id}/reject`, { adminRemarks });
    return data;
  },
  cancelApprovedLeave: async (id, cancellationReason = '') => {
    const { data } = await api.patch(`/admin/leaves/${id}/cancel`, { cancellationReason });
    return data;
  },
  getReports: async (year) => {
    const { data } = await api.get('/admin/reports', { params: year ? { year } : {} });
    return data;
  },
};
