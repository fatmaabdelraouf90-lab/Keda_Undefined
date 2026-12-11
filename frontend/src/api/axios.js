import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('medicare_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const hadToken = !!localStorage.getItem('medicare_token');
    if (error.response?.status === 401 && hadToken) {
      localStorage.removeItem('medicare_token');
      localStorage.removeItem('medicare_user');
      if (window.location.pathname !== '/login') {
        window.location.assign('/login?session=expired');
      }
    }
    return Promise.reject(error);
  }
);

export default api;