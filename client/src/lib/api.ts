
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for auth
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor for errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/staff/login';
    }
    return Promise.reject(error);
  }
);

// ========== TENANT API ==========
export const tenantApi = {
  getById: (id: string) => api.get(`/tenants/${id}`),
  getBySubdomain: (subdomain: string) => api.get(`/tenants/subdomain/${subdomain}`),
  getAll: () => api.get('/tenants'),
};

// ========== STAFF API ==========
export const staffApi = {
  getByTenant: (tenantId: string) => api.get(`/staff/tenant/${tenantId}`),
  getById: (id: string) => api.get(`/staff/${id}`),
  getProfile: () => api.get('/staff/me/profile'),
  updateProfile: (data: any) => api.put('/staff/me/profile', data),
  getSchedule: () => api.get('/staff/me/schedule'),
  updateSchedule: (data: any) => api.put('/staff/me/schedule', data),
};

// ========== SERVICE API ==========
export const serviceApi = {
  getByTenant: (tenantId: string) => api.get(`/services/tenant/${tenantId}`),
};

// ========== APPOINTMENT API ==========
export const appointmentApi = {
  create: (tenantId: string, data: any) => api.post(`/appointments/tenant/${tenantId}`, data),
  getByTenant: (tenantId: string, params?: any) => api.get(`/appointments/tenant/${tenantId}`, { params }),
  getMyAppointments: (date?: string) => api.get('/appointments/me', { params: { date } }),
  getById: (id: string) => api.get(`/appointments/${id}`),
  updateStatus: (id: string, data: any) => api.patch(`/appointments/${id}/status`, data),
  cancel: (id: string, reason?: string) => api.delete(`/appointments/${id}`, { data: { reason } }),
};

// ========== AVAILABILITY API ==========
export const availabilityApi = {
  getStaffSlots: (staffId: string, params: { tenantId: string; serviceId: string; date: string }) =>
    api.get(`/availability/staff/${staffId}`, { params }),
  getAnyStaffSlots: (params: { tenantId: string; serviceId: string; date: string }) =>
    api.get('/availability/any', { params }),
  getTenantAvailability: (tenantId: string, date: string) =>
    api.get(`/availability/tenant/${tenantId}`, { params: { date } }),
};

// ========== AUTH API ==========
export const authApi = {
  login: (email: string, password: string) => api.post('/auth/login', { email, password }),
};
