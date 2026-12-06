const RAW_API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const CLEAN_BASE = String(RAW_API_URL).trim().replace(/\/+$/, '');
const API_BASE = CLEAN_BASE.endsWith('/api') ? CLEAN_BASE : `${CLEAN_BASE}/api`;

const SESSION_KEY = 'puyo_auth_session';

function getStoredToken() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.token || null;
  } catch {
    return null;
  }
}

function getAuthHeaders(extraHeaders = {}) {
  const token = getStoredToken();
  return {
    ...extraHeaders,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function authFetch(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: getAuthHeaders(options.headers || {}),
  });

  if (res.status === 401) {
    localStorage.removeItem(SESSION_KEY);
    window.dispatchEvent(new Event('puyo-auth-expired'));
  }

  return res;
}

async function parseResponse(res, endpoint) {
  const text = await res.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { message: text || `HTTP ${res.status}` };
  }

  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status}) at ${endpoint}`);
  }
  return data;
}

export const inventoryService = {
  async getOverview() {
    const endpoint = `${API_BASE}/inventory`;
    const res = await authFetch(endpoint, { cache: 'no-store' });
    return parseResponse(res, endpoint);
  },

  async addItem(payload) {
    const endpoint = `${API_BASE}/inventory/items`;
    const res = await authFetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return parseResponse(res, endpoint);
  },

  async updateLocation(id, storage_location) {
    const endpoint = `${API_BASE}/inventory/items/${id}/location`;
    const res = await authFetch(endpoint, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ storage_location }),
    });
    return parseResponse(res, endpoint);
  },

  async deleteItem(id) {
    const endpoint = `${API_BASE}/inventory/items/${id}`;
    const res = await authFetch(endpoint, {
      method: 'DELETE',
    });
    return parseResponse(res, endpoint);
  },

  async createRequestBatch(payload) {
    const endpoint = `${API_BASE}/inventory/requests`;
    const res = await authFetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return parseResponse(res, endpoint);
  },

  async reviewRequestItem(requestItemId, payload) {
    const endpoint = `${API_BASE}/inventory/request-items/${requestItemId}/review`;
    const res = await authFetch(endpoint, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return parseResponse(res, endpoint);
  },

  async createRetrievalBatch(payload) {
    const endpoint = `${API_BASE}/inventory/retrievals`;
    const res = await authFetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return parseResponse(res, endpoint);
  },

  async reviewRetrievalItem(retrievalItemId, payload) {
    const endpoint = `${API_BASE}/inventory/retrieval-items/${retrievalItemId}/review`;
    const res = await authFetch(endpoint, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return parseResponse(res, endpoint);
  },
};