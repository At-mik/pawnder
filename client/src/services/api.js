import axios from 'axios';

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();

if (!configuredApiUrl) {
  console.warn('VITE_API_URL is missing. Falling back to same-origin /api/v1.');
}

export const API_BASE_URL = configuredApiUrl || '/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('pawnder_token');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = String(error.config?.url || '');
    const isAuthEndpoint = ['/auth/login', '/auth/register', '/auth/social-login'].some((path) =>
      requestUrl.includes(path),
    );

    if (status === 401 && !isAuthEndpoint) {
      const message = 'Session expired. Please login again.';
      localStorage.removeItem('pawnder_token');
      localStorage.removeItem('pawnder_user');
      localStorage.removeItem('pawnder_active_pet');
      sessionStorage.setItem('pawnder_session_notice', message);

      if (error.response?.data) {
        error.response.data.message = message;
      }

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('pawnder:session-expired'));

        if (window.location.pathname !== '/login') {
          window.location.assign('/login');
        }
      }
    }

    return Promise.reject(error);
  },
);

export default api;
