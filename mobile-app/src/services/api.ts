import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const TOKEN_KEY = 'fitapp_auth_token';
const USER_KEY = 'fitapp_user_info';
const isWeb = Platform.OS === 'web';

// Fallback to local machine address. The user can set EXPO_PUBLIC_API_URL in a local .env file.
export const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';

export const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Attach bearer token if present
api.interceptors.request.use(
  async (config) => {
    try {
      const token = isWeb ? localStorage.getItem(TOKEN_KEY) : await SecureStore.getItemAsync(TOKEN_KEY);
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error('Failed to retrieve token from storage', error);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Auth storage helpers
export const authStorage = {
  async setToken(token: string) {
    if (isWeb) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      await SecureStore.setItemAsync(TOKEN_KEY, token);
    }
  },
  async getToken() {
    if (isWeb) {
      return localStorage.getItem(TOKEN_KEY);
    } else {
      return await SecureStore.getItemAsync(TOKEN_KEY);
    }
  },
  async removeToken() {
    if (isWeb) {
      localStorage.removeItem(TOKEN_KEY);
    } else {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
    }
  },
  async setUser(user: { id: string; name: string; email: string }) {
    const userJson = JSON.stringify(user);
    if (isWeb) {
      localStorage.setItem(USER_KEY, userJson);
    } else {
      await SecureStore.setItemAsync(USER_KEY, userJson);
    }
  },
  async getUser() {
    const userJson = isWeb ? localStorage.getItem(USER_KEY) : await SecureStore.getItemAsync(USER_KEY);
    return userJson ? JSON.parse(userJson) : null;
  },
  async clearAuth() {
    if (isWeb) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } else {
      await Promise.all([
        SecureStore.deleteItemAsync(TOKEN_KEY),
        SecureStore.deleteItemAsync(USER_KEY)
      ]);
    }
  }
};

// API Endpoint calls
export const apiService = {
  // Authentication
  async login(email: string, password: string) {
    const response = await api.post('/api/auth/mobile/login', { email, password });
    if (response.data.success && response.data.token) {
      await authStorage.setToken(response.data.token);
      await authStorage.setUser(response.data.user);
    }
    return response.data;
  },

  // Members Management
  async getMembers(params?: { search?: string; status?: string; paymentStatus?: string; type?: string; page?: number; limit?: number }) {
    const response = await api.get('/api/members', { params });
    return response.data;
  },

  async getMember(id: string) {
    const response = await api.get(`/api/members/${id}`);
    return response.data;
  },

  async createMember(data: any) {
    const response = await api.post('/api/members', data);
    return response.data;
  },

  async updateMember(id: string, data: any) {
    const response = await api.put(`/api/members/${id}`, data);
    return response.data;
  },

  async deleteMember(id: string) {
    const response = await api.delete(`/api/members/${id}`);
    return response.data;
  },

  async deleteMember(id: string) {
    const response = await api.delete(`/api/members/${id}`);
    return response.data;
  },

  // Finances & Overview Stats
  async getFinanceSummary(params?: { startDate?: string; endDate?: string }) {
    const response = await api.get('/api/finance', { params });
    return response.data;
  },

  async getTransactions(params?: { startDate?: string; endDate?: string; type?: string; page?: number; limit?: number }) {
    const response = await api.get('/api/finance', { params });
    return response.data;
  },

  async getRenewals(params?: { month?: string | number; year?: string | number }) {
    const response = await api.get('/api/finance/renewals', { params });
    return response.data;
  },

  async getFinanceAnalytics(params?: { startDate?: string; endDate?: string }) {
    const response = await api.get('/api/finance/analytics', { params });
    return response.data;
  },

  // Setup / Lookup Data
  async getPlans() {
    const response = await api.get('/api/plans');
    return response.data;
  },

  async getPTPlans() {
    const response = await api.get('/api/pt-plans');
    return response.data;
  },

  async getTrainers() {
    const response = await api.get('/api/trainers');
    return response.data;
  },

  async getDashboardStats() {
    const response = await api.get('/api/dashboard');
    return response.data;
  },

  // Attendance
  async getAttendance() {
    const response = await api.get('/api/mobile/attendance');
    return response.data;
  },

  async markAttendance(action: 'check-in' | 'check-out', location?: any) {
    const response = await api.post('/api/mobile/attendance', { action, location });
    return response.data;
  },

  async getAllAttendance(userType: string = 'Trainer') {
    const response = await api.get('/api/attendance', { params: { userType } });
    return response.data;
  },

  async getAllTrainers() {
    const response = await api.get('/api/trainers');
    return response.data;
  },

  async getTrainerById(id: string) {
    const response = await api.get(`/api/trainers/${id}`);
    return response.data;
  },

  async getTrainerClients(id: string) {
    const response = await api.get(`/api/trainers/${id}/clients`);
    return response.data;
  },

  async getTrainerPtHistory(id: string) {
    const response = await api.get(`/api/trainers/${id}/pt-history`);
    return response.data;
  },

  async getTrainerPayments(id: string) {
    const response = await api.get(`/api/trainers/${id}/payments`);
    return response.data;
  },

  async getTrainerSalaryEstimate(id: string) {
    const response = await api.get(`/api/trainers/${id}/salary`);
    return response.data;
  },

  async getAttendanceHistory(userId: string, userType: string = 'Trainer') {
    const response = await api.get('/api/attendance/history', { params: { userId, userType } });
    return response.data;
  }
};
