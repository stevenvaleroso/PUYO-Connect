import { getStoredAuthToken } from '../context/AuthContext';

const RAW_API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const CLEAN_BASE = String(RAW_API_URL).trim().replace(/\/+$/, '');
const API_BASE = CLEAN_BASE.endsWith('/api') ? CLEAN_BASE : `${CLEAN_BASE}/api`;

async function request(path, options = {}) {
  const token = getStoredAuthToken();
  const res = await fetch(`${API_BASE}/auth${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (res.status === 401) {
    localStorage.removeItem('puyo_auth_session');
    window.dispatchEvent(new Event('puyo-auth-expired'));
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status}).`);
  }
  return data;
}

export const authService = {
  async getUsers() {
    return request('/users');
  },

  async updateUserRole(id, role) {
    return request(`/users/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
  },

  async updateAccount(payload) {
    return request('/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
};
