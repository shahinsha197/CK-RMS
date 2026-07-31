import axios from 'axios';

const getApiUrl = () => {
  try {
    const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:8000/api/v1';
    console.log('[API] Connecting to:', API_BASE_URL);
    return API_BASE_URL;
  } catch (e) {
    return 'http://localhost:8000/api/v1';
  }
};

export const api = axios.create({
  baseURL: getApiUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('ck_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Only clear stored auth session if a protected resource route (not login/register) returns 401
    const requestUrl = error.config?.url || '';
    if (error.response && error.response.status === 401 && !requestUrl.includes('/auth/login') && !requestUrl.includes('/auth/register')) {
      localStorage.removeItem('ck_token');
      localStorage.removeItem('ck_user');
    }
    return Promise.reject(error);
  }
);
