import api from './api';

export const leaveService = {
  applyLeave: async (formData) => {
    const { data } = await api.post('/leaves/apply', formData, {
      headers:
        formData instanceof FormData
          ? { 'Content-Type': 'multipart/form-data' }
          : { 'Content-Type': 'application/json' },
    });
    return data;
  },
  getMyLeaves: async (params = {}) => {
    const { data } = await api.get('/leaves/my-leaves', { params });
    return data;
  },
  getLeaveById: async (id) => {
    const { data } = await api.get(`/leaves/${id}`);
    return data;
  },
  cancelLeave: async (id, cancellationReason = '') => {
    const { data } = await api.put(`/leaves/${id}/cancel`, { cancellationReason });
    return data;
  },
  downloadDocument: async (id, filename) => {
    const response = await api.get(`/leaves/${id}/document`, {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename || 'supporting-document');
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
