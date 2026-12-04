import { getStoredAuthToken } from '../context/AuthContext';

const RAW_API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const CLEAN_BASE = String(RAW_API_URL).trim().replace(/\/+$/, '');
const API_BASE = CLEAN_BASE.endsWith('/api') ? CLEAN_BASE : `${CLEAN_BASE}/api`;
const UPLOADS_BASE = API_BASE.replace(/\/api$/, '');

async function authFetch(url, options = {}) {
  const token = getStoredAuthToken();
  const headers = {
    ...(options.headers || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  const res = await fetch(url, { ...options, headers });
  if (res.status === 401) {
    localStorage.removeItem('puyo_auth_session');
    window.dispatchEvent(new Event('puyo-auth-expired'));
  }
  return res;
}

async function parseJson(res, url) {
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { message: text || `HTTP ${res.status}` };
  }
  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status}) at ${url}`);
  }
  return data;
}

export const organizationService = {
  async getOfficers() {
    const url = `${API_BASE}/organization/officers`;
    const res = await authFetch(url);
    return parseJson(res, url);
  },

  async addOfficer(payload) {
    const url = `${API_BASE}/organization/officers`;
    const res = await authFetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return parseJson(res, url);
  },

  async updateOfficer(id, payload) {
    const url = `${API_BASE}/organization/officers/${id}`;
    const res = await authFetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return parseJson(res, url);
  },

  async uploadOfficerPhoto(id, file) {
    const url = `${API_BASE}/organization/officers/${id}/photo`;
    const formData = new FormData();
    formData.append('photo', file);
    const res = await authFetch(url, { method: 'POST', body: formData });
    return parseJson(res, url);
  },

  getOfficerPhotoUrl(filename) {
    return `${UPLOADS_BASE}/uploads/officers/${encodeURIComponent(filename)}`;
  },

  async deleteOfficer(id) {
    const url = `${API_BASE}/organization/officers/${id}`;
    const res = await authFetch(url, { method: 'DELETE' });
    return parseJson(res, url);
  },
};