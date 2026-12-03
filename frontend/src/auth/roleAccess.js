export const ROLE_PERMISSIONS = {
  OPERATIONS: {
    homePath: '/inventory',
    sections: ['inventory'],
  },
  FINANCIAL: {
    homePath: '/financial',
    sections: ['financial'],
  },
  SECRETARIAT: {
    homePath: '/documents',
    sections: ['documents'],
  },
  OVERALL: {
    homePath: '/dashboard',
    sections: ['dashboard', 'inventory', 'financial', 'documents', 'organization'],
  },
};

export function canAccessSection(role, section) {
  const normalizedRole = String(role || '').toUpperCase();
  const allowed = ROLE_PERMISSIONS[normalizedRole]?.sections || [];
  return allowed.includes(section);
}

export function getHomePathForRole(role) {
  const normalizedRole = String(role || '').toUpperCase();
  return ROLE_PERMISSIONS[normalizedRole]?.homePath || '/login';
}