import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('saa_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const path = window.location.pathname;
      if (path !== '/login' && path !== '/register' && path !== '/') {
        localStorage.removeItem('saa_token');
        localStorage.removeItem('saa_user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const extractApiError = (err, fallback = 'An unexpected error occurred.') => {
  if (err?.response?.data?.detail) {
    const detail = err.response.data.detail;
    if (Array.isArray(detail)) {
      return detail.map((d) => `${d.loc?.slice(-1)[0] || 'field'}: ${d.msg}`).join('; ');
    }
    return String(detail);
  }
  if (err?.message) return err.message;
  return fallback;
};

export const authApi = {
  register: (data) => api.post('/auth/register', data).then((r) => r.data),
  login: (data) => api.post('/auth/login', data).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
  updateProfile: (data) => api.put('/auth/profile', data).then((r) => r.data),
};

export const diseaseApi = {
  predict: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api
      .post('/disease/predict', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60000,
      })
      .then((r) => r.data);
  },
  reports: () => api.get('/disease/reports').then((r) => r.data),
};

export const cropApi = {
  recommend: (payload) => api.post('/crop/recommend', payload).then((r) => r.data),
};

export const weatherApi = {
  get: (location) =>
    api.get('/weather', { params: location ? { location } : {} }).then((r) => r.data),
};

export const chatApi = {
  ask: (message) => api.post('/chat', { message }).then((r) => r.data),
};

export const dashboardApi = {
  get: () => api.get('/dashboard').then((r) => r.data),
};

export const historyApi = {
  get: () => api.get('/history').then((r) => r.data),
};

export const healthApi = {
  get: () => api.get('/health').then((r) => r.data),
};

export default api;
