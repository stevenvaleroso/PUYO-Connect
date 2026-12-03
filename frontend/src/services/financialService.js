import { getStoredAuthToken } from '../context/AuthContext';

const RAW_API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const CLEAN_BASE = String(RAW_API_URL).trim().replace(/\/+$/, '');
const API_BASE = CLEAN_BASE.endsWith('/api') ? CLEAN_BASE : `${CLEAN_BASE}/api`;

function getAuthHeaders(extraHeaders = {}) {
  const token = getStoredAuthToken();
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
    localStorage.removeItem('puyo_auth_session');
    window.dispatchEvent(new Event('puyo-auth-expired'));
  }

  return res;
}

async function parseResponse(res) {
  const text = await res.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { message: text || `HTTP ${res.status}` };
  }

  if (!res.ok) {
    throw new Error(data.message || `Financial API request failed (${res.status})`);
  }
  return data;
}

function buildBatchFormData(payload) {
  const fd = new FormData();
  fd.append('fund_scope', payload.fund_scope || 'project');
  fd.append('project_name', payload.project_name || '');
  fd.append('flow_type', payload.flow_type || '');
  fd.append('entry_date', payload.entry_date || '');
  fd.append('recorded_by', payload.recorded_by || '');
  fd.append('payment_method', payload.payment_method || 'Cash');
  fd.append('reference_no', payload.reference_no || '');

  const serializedItems = (payload.items || []).map((item, idx) => {
    if (item.evidenceFile) {
      fd.append(`evidence_${idx}`, item.evidenceFile);
    }
    const { evidenceFile, ...rest } = item;
    return rest;
  });

  fd.append('items', JSON.stringify(serializedItems));
  return fd;
}

function buildSingleFormData(payload) {
  const fd = new FormData();
  Object.entries(payload).forEach(([key, val]) => {
    if (key === 'evidenceFile') {
      if (val) fd.append('evidence', val);
    } else if (val !== undefined && val !== null) {
      fd.append(key, String(val));
    }
  });
  return fd;
}

export const financialService = {
  async getOverview() {
    const res = await authFetch(`${API_BASE}/financial`);
    return parseResponse(res);
  },

  async createRecord(payload) {
    const hasFile = Boolean(payload?.evidenceFile);
    const res = await authFetch(`${API_BASE}/financial/records`, {
      method: 'POST',
      ...(hasFile
        ? { body: buildSingleFormData(payload) }
        : {
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          }),
    });
    return parseResponse(res);
  },

  async createBatch(payload) {
    const hasAnyFile = (payload?.items || []).some((item) => Boolean(item.evidenceFile));
    const res = await authFetch(`${API_BASE}/financial/records/batch`, {
      method: 'POST',
      ...(hasAnyFile
        ? { body: buildBatchFormData(payload) }
        : {
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          }),
    });
    return parseResponse(res);
  },

  async updateRecord(id, payload) {
    const hasFile = Boolean(payload?.evidenceFile);
    const res = await authFetch(`${API_BASE}/financial/records/${id}`, {
      method: 'PUT',
      ...(hasFile
        ? { body: buildSingleFormData(payload) }
        : {
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          }),
    });
    return parseResponse(res);
  },

  async deleteRecord(id) {
    const res = await authFetch(`${API_BASE}/financial/records/${id}`, {
      method: 'DELETE',
    });
    return parseResponse(res);
  },
};