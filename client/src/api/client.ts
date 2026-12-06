import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('pjaa_admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isInvalidOrExpiredToken =
      error.response?.status === 403 &&
      error.response.data?.error === 'Invalid or expired token';

    if (error.response && (error.response.status === 401 || isInvalidOrExpiredToken)) {
      localStorage.removeItem('pjaa_admin_token');
      localStorage.removeItem('pjaa_admin_user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
