export const ROLE_NAV_MAP = {
  OVERALL: [
    'home',
    'financial',
    'inventory',
    'requests',
    'documents',
    'organizations',
    'executive-directory',
    'sk-chair',
    'reports',
    'roles',
    'settings',
  ],
  OPERATIONS: ['inventory'],
  FINANCIAL: ['financial'],
  SECRETARIAT: ['documents'],
};

export function normalizeRole(rawRole) {
  const cleaned = String(rawRole || '').trim().toUpperCase();
  if (['OVERALL', 'OPERATIONS', 'FINANCIAL', 'SECRETARIAT'].includes(cleaned)) {
    return cleaned;
  }
  return 'OPERATIONS';
}

export function canAccessNav(role, navId) {
  const normalized = normalizeRole(role);
  const allowed = ROLE_NAV_MAP[normalized] || [];
  return allowed.includes(navId);
}

export function getDefaultNavForRole(role) {
  const normalized = normalizeRole(role);
  if (normalized === 'OVERALL') return 'home';
  if (normalized === 'FINANCIAL') return 'financial';
  if (normalized === 'SECRETARIAT') return 'documents';
  return 'inventory';
}

export function getHomePathForRole(role) {
  const nav = getDefaultNavForRole(role);
  return nav === 'home' ? '/' : `/${nav}`;
}