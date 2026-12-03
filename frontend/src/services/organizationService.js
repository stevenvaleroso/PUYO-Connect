const RAW_API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const CLEAN_BASE = String(RAW_API_URL).trim().replace(/\/+$/, '');
const API_BASE = CLEAN_BASE.endsWith('/api') ? CLEAN_BASE : `${CLEAN_BASE}/api`;
const ORIGIN_BASE = API_BASE.replace(/\/api$/, '');

async function parseJson(res, url) {
  const text = await res.text();
  let data = {};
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
    const res = await fetch(url);
    return parseJson(res, url);
  },

  async addOfficer(formData) {
    const url = `${API_BASE}/organization/officers`;
    const res = await fetch(url, { method: 'POST', body: formData });
    return parseJson(res, url);
  },

  async updateOfficer(id, formData) {
    const url = `${API_BASE}/organization/officers/${id}`;
    const res = await fetch(url, { method: 'PUT', body: formData });
    return parseJson(res, url);
  },

  async deleteOfficer(id) {
    const url = `${API_BASE}/organization/officers/${id}`;
    const res = await fetch(url, { method: 'DELETE' });
    return parseJson(res, url);
  },

  getPhotoUrl(photoFilename) {
    if (!photoFilename) return null;
    return `${ORIGIN_BASE}/uploads/officers/${encodeURIComponent(photoFilename)}`;
  },
};