import {
  Building2,
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShieldCheck,
  Wallet,
} from 'lucide-react';

const PAGE_META = {
  home: {
    title: 'Home',
    description: 'Your organization at a glance',
    icon: LayoutDashboard,
  },
  financial: {
    title: 'Financial Records',
    description: 'Track funds, expenses, and contributions',
    icon: Wallet,
  },
  inventory: {
    title: 'Equipment Inventory',
    description: 'Manage supplies and equipment',
    icon: Package,
  },
  requests: {
    title: 'Requests & Approvals',
    description: 'Review pending requests and returns',
    icon: ClipboardCheck,
  },
  documents: {
    title: 'Organization Documents',
    description: 'Keep important records organized',
    icon: FileText,
  },
  organizations: {
    title: 'Partner Organizations',
    description: 'Manage your community partnerships',
    icon: Building2,
  },
  roles: {
    title: 'Roles & Access',
    description: 'Manage workspace permissions',
    icon: ShieldCheck,
  },
  settings: {
    title: 'Account Settings',
    description: 'Manage your profile and preferences',
    icon: Settings,
  },
};

export default function DashboardHeader({
  activeNav,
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
  const page = PAGE_META[activeNav] || PAGE_META.home;
  const PageIcon = page.icon;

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

      <div className="puyo-topbar-brand">
        <span className="puyo-topbar-icon" aria-hidden="true">
          <PageIcon size={20} />
        </span>
        <div className="puyo-page-copy">
          <p className="puyo-page-eyebrow">PUYO CONNECT <span>•</span> WORKSPACE</p>
          <h1 className="puyo-page-title">{page.title}</h1>
          <p className="puyo-page-description">{page.description}</p>
        </div>
      </div>

      <div className="puyo-topbar-actions">
        <div className="puyo-profile-pill">
          <div className="puyo-avatar">{initials || 'U'}</div>
          <div className="puyo-profile-copy">
            <div className="puyo-profile-name">{displayName}</div>
            <div className="puyo-profile-role">{role || 'User'}</div>
          </div>
        </div>
        <button
          type="button"
          className="puyo-signout-btn"
          aria-label="Sign out"
          onClick={onLogout}
        >
          <LogOut size={17} />
          <span>Sign out</span>
        </button>
      </div>
    </header>
  );
}
