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

export const documentService = {
  async getDocuments({ type = 'All', q = '' } = {}) {
    const params = new URLSearchParams();
    if (type && type !== 'All') params.set('type', type);
    if (q && q.trim()) params.set('q', q.trim());
    const qs = params.toString();
    const url = `${API_BASE}/documents${qs ? `?${qs}` : ''}`;
    const res = await fetch(url);
    return parseJson(res, url);
  },

  async uploadDocument(formData) {
    const url = `${API_BASE}/documents`;
    const res = await fetch(url, {
      method: 'POST',
      body: formData,
    });
    return parseJson(res, url);
  },

  async deleteDocument(id) {
    const url = `${API_BASE}/documents/${id}`;
    const res = await fetch(url, { method: 'DELETE' });
    return parseJson(res, url);
  },

  getFileUrl(storedFilename) {
    return `${ORIGIN_BASE}/uploads/secretariat/${encodeURIComponent(storedFilename)}`;
  },
};