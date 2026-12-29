import axios from 'axios';

const TOKEN_STORAGE_KEY = 'nexora_auth_token';

export function getAuthToken() {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token) {
  try {
    if (token) window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  },
  timeout: 20000
});

api.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const reqUrl = String(error.config?.url || '');
    const serverMsg = error.response?.data?.message;
    const isProxyDown = !serverMsg && (status === 502 || status === 503 || status === 504 || (status === 500 && typeof error.response?.data === 'string'));
    const message =
      serverMsg ||
      (error.code === 'ERR_NETWORK' || isProxyDown
        ? 'Cannot reach the NEXORA backend server. Please verify the server is running.'
        : 'Unable to complete this request. Please try again.');

    if (status === 401 && !reqUrl.includes('/auth/login') && !reqUrl.includes('/auth/me')) {
      setAuthToken(null);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('nexora:unauthorized'));
      }
    }

    const enriched = new Error(message);
    enriched.status = status;
    enriched.fieldErrors = error.response?.data?.errors || {};
    return Promise.reject(enriched);
  }
);

export const authApi = {
  login: (data) => api.post('/auth/login', data).then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data)
};

export const dashboardApi = {
  get: () => api.get('/dashboard').then((r) => r.data)
};

export const clientsApi = {
  list: (params) => api.get('/clients', { params }).then((r) => r.data),
  get: (id) => api.get(`/clients/${id}`).then((r) => r.data),
  create: (data) => api.post('/clients', data).then((r) => r.data),
  update: (id, data) => api.put(`/clients/${id}`, data).then((r) => r.data),
  archive: (id) => api.delete(`/clients/${id}`).then((r) => r.data)
};

export const categoriesApi = {
  list: (params) => api.get('/service-categories', { params }).then((r) => r.data),
  create: (data) => api.post('/service-categories', data).then((r) => r.data),
  update: (id, data) => api.put(`/service-categories/${id}`, data).then((r) => r.data)
};

export const projectsApi = {
  list: (params) => api.get('/projects', { params }).then((r) => r.data),
  get: (id) => api.get(`/projects/${id}`).then((r) => r.data),
  create: (data) => api.post('/projects', data).then((r) => r.data),
  update: (id, data) => api.put(`/projects/${id}`, data).then((r) => r.data),
  archive: (id) => api.delete(`/projects/${id}`).then((r) => r.data),
  renew: (id, data) => api.post(`/projects/${id}/renew`, data).then((r) => r.data),
  history: (id) => api.get(`/projects/${id}/renewal-history`).then((r) => r.data)
};

export const paymentsApi = {
  list: (params) => api.get('/payments', { params }).then((r) => r.data),
  get: (id) => api.get(`/payments/${id}`).then((r) => r.data),
  create: (data) => api.post('/payments', data).then((r) => r.data),
  update: (id, data) => api.put(`/payments/${id}`, data).then((r) => r.data)
};

export const renewalsApi = {
  list: () => api.get('/renewals').then((r) => r.data),
  upcoming: (days = 7) => api.get('/renewals/upcoming', { params: { days } }).then((r) => r.data),
  expired: () => api.get('/renewals/expired').then((r) => r.data),
  checkNow: () => api.post('/renewals/check-now').then((r) => r.data)
};

export const notificationsApi = {
  list: (params) => api.get('/notifications', { params }).then((r) => r.data),
  markRead: (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => api.patch('/notifications/read-all').then((r) => r.data)
};

export const reportsApi = {
  revenue: (params) => api.get('/reports/revenue', { params }).then((r) => r.data),
  services: () => api.get('/reports/services').then((r) => r.data),
  renewals: (params) => api.get('/reports/renewals', { params }).then((r) => r.data)
};

export const settingsApi = {
  updateProfile: (data) => api.put('/settings/profile', data).then((r) => r.data),
  changePassword: (data) => api.put('/settings/password', data).then((r) => r.data),
  activityLogs: (params) => api.get('/settings/activity-logs', { params }).then((r) => r.data)
};

export default api;
