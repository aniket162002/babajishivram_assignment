import axios from 'axios';

let sessionRevokedHandler = null;

export function setSessionRevokedHandler(fn) {
  sessionRevokedHandler = fn;
}

const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ep_token');
  const tz = localStorage.getItem('ep_timezone');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (tz) {
    config.headers['x-timezone'] = tz;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const code = error.response?.data?.code;
    const status = error.response?.status;
    if (status === 401 && code === 'SESSION_REVOKED' && sessionRevokedHandler) {
      sessionRevokedHandler(
        error.response?.data?.message ||
          'You have logged in from another browser or device, so you have been logged out from here.'
      );
    }
    return Promise.reject(error);
  }
);

export default api;
