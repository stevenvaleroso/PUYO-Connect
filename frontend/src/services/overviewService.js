const RAW_API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const CLEAN_BASE = String(RAW_API_URL).trim().replace(/\/+$/, '');
const API_BASE = CLEAN_BASE.endsWith('/api') ? CLEAN_BASE : `${CLEAN_BASE}/api`;

function getToken() {
  try {
    const raw = localStorage.getItem('puyo_auth_session');
    if (!raw) return '';
    const parsed = JSON.parse(raw);
    return parsed?.token || parsed?.accessToken || '';
  } catch {
    return '';
  }
}

export async function fetchFromBackend(path) {
  const token = getToken();
  const url = `${API_BASE}${path}`;
  const res = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (res.status === 401) {
    localStorage.removeItem('puyo_auth_session');
    window.dispatchEvent(new Event('puyo-auth-expired'));
    throw new Error('Session expired. Please sign in again.');
  }

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text ? { message: text } : null;
  }

  if (!res.ok) {
    throw new Error(data?.message || data?.error || `Request failed (${res.status}) at ${url}`);
  }

  return data;
}