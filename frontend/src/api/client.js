import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api',
  timeout: 60000,
});

export const anonymiseText  = (data) => api.post('/anonymise', data);
export const anonymiseFile  = (formData) => api.post('/anonymise/file', formData);
export const summariseText  = (data) => api.post('/summarise', data);
export const summariseFile  = (formData) => api.post('/summarise/file', formData);
export const checkComplete  = (data) => api.post('/completeness', data);
export const checkCompleteFile = (formData) => api.post('/completeness/file', formData);
export const compareDocs    = (data) => api.post('/compare', data);
export const classifyCase   = (data) => api.post('/classify', data);
export const classifyFile   = (formData) => api.post('/classify/file', formData);
export const inspectReport  = (data) => api.post('/inspect', data);
export const inspectFile    = (formData) => api.post('/inspect/file', formData);
export const healthCheck    = ()     => api.get('/health');

export default api;
