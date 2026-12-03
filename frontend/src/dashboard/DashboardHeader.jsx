import { LogOut, Menu, Search } from 'lucide-react';

const TITLES = {
  home: 'Home',
  financial: 'Financial Records',
  inventory: 'Equipment Inventory',
  requests: 'Requests & Approvals',
  documents: 'Organization Documents',
  organizations: 'Partner Organizations',
  'executive-directory': 'Executive Directory',
  'sk-chair': 'SK Chair',
  reports: 'Reports & PDFs',
  roles: 'Roles & Access',
  settings: 'System Settings',
};

export default function DashboardHeader({
  activeNav,
  searchQuery,
  onSearchChange,
  user,
  role,
  onLogout,
  onToggleMobileMenu,
}) {
  const displayName = user?.name || user?.fullName || user?.username || 'Account';
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  return (
    <header className="puyo-topbar">
      {onToggleMobileMenu && (
        <button
          type="button"
          className="puyo-icon-btn puyo-mobile-menu-toggle"
          aria-label="Toggle navigation"
          onClick={onToggleMobileMenu}
        >
          <Menu size={18} />
        </button>
      )}

      <div className="puyo-page-title">
        <span>{TITLES[activeNav] || 'Dashboard'}</span>
        <span className="puyo-est-pill">PUYO Connect</span>
      </div>

      <div className="puyo-search-box">
        <Search size={16} color="#64748b" />
        <input
          type="text"
          value={searchQuery}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search records or documents..."
          aria-label="Search records or documents"
        />
      </div>

      <div className="puyo-topbar-actions">
        <div className="puyo-profile-pill">
          <div className="puyo-avatar">{initials || 'U'}</div>
          <div>
            <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#0f172a', lineHeight: 1.2 }}>
              {displayName}
            </div>
            <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#5b6b88' }}>
              {role || 'User'}
            </div>
          </div>
        </div>
        <button
          type="button"
          className="puyo-icon-btn"
          aria-label="Sign out"
          onClick={onLogout}
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}
