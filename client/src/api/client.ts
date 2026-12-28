import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export const apiClient = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('starkops-token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const currentPath = window.location.pathname;
      if (currentPath !== '/login' && currentPath !== '/register') {
        localStorage.removeItem('starkops-token');
        localStorage.removeItem('starkops-user');
        window.dispatchEvent(new CustomEvent('starkops:unauthorized'));
      }
    }
    const serverMsg = error.response?.data?.error?.message;
    if (serverMsg) {
      return Promise.reject(new Error(serverMsg));
    }
    if (!error.response) {
      return Promise.reject(
        new Error('Cannot reach STARKOPS backend server (port 5000). Restart `npm run dev` and try again.')
      );
    }
    return Promise.reject(error);
  }
);
