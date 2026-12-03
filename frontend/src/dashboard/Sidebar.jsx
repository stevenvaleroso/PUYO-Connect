import React from 'react';
import puyoLogo from '../assets/puyologo.jpg';
import { canAccessNav, normalizeRole } from '../utils/roleAccess';
import {
  Home,
  Wallet,
  Package,
  ClipboardCheck,
  FileText,
  UsersRound,
  UserCheck,
  Award,
  FileBarChart2,
  ShieldCheck,
  Settings,
} from 'lucide-react';

const COMMUNITY_LINKS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'financial', label: 'Financial', icon: Wallet },
  { id: 'inventory', label: 'Inventory', icon: Package },
  { id: 'requests', label: 'Requests', icon: ClipboardCheck, dynamicBadge: true },
  { id: 'documents', label: 'Documents', icon: FileText },
  { id: 'organizations', label: 'Our organizations', icon: UsersRound },
  { id: 'executive-directory', label: 'Executive Directory', icon: UserCheck },
  { id: 'sk-chair', label: 'SK Chair', icon: Award },
  { id: 'reports', label: 'Reports & PDFs', icon: FileBarChart2 },
];

const MANAGE_LINKS = [
  { id: 'roles', label: 'Roles & access', icon: ShieldCheck },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ activeNav, onSelectNav, pendingNotifCount = 0, userRole = 'OVERALL' }) {
  const role = normalizeRole(userRole);
  const visibleCommunityLinks = COMMUNITY_LINKS.filter((item) => canAccessNav(role, item.id));
  const visibleManageLinks = MANAGE_LINKS.filter((item) => canAccessNav(role, item.id));

  return (
    <aside className="puyo-sidebar">
      <div>
        <div className="puyo-brand">
          <img
            src={puyoLogo}
            alt="PUYO Logo"
            className="puyo-brand-logo"
          />
          <div>
            <div className="puyo-brand-title">PUYO</div>
            <div className="puyo-brand-sub">CONNECT</div>
          </div>
        </div>

        <div className="puyo-nav-label">Your Community Space</div>
        <nav className="puyo-nav-list">
          {visibleCommunityLinks.map((item) => {
            const Icon = item.icon;
            const badgeValue = item.dynamicBadge ? pendingNotifCount : item.badge;
            return (
              <button
                key={item.id}
                type="button"
                className={`puyo-nav-item ${activeNav === item.id ? 'active' : ''}`}
                onClick={() => onSelectNav(item.id)}
              >
                <span className="puyo-nav-left">
                  <Icon size={18} />
                  <span>{item.label}</span>
                </span>
                {badgeValue > 0 && (
                  <span className="puyo-nav-badge">{badgeValue}</span>
                )}
              </button>
            );
          })}
        </nav>

        {visibleManageLinks.length > 0 && (
          <>
            <div className="puyo-nav-label" style={{ marginTop: 22 }}>Manage</div>
            <nav className="puyo-nav-list">
              {visibleManageLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`puyo-nav-item ${activeNav === item.id ? 'active' : ''}`}
                    onClick={() => onSelectNav(item.id)}
                  >
                    <span className="puyo-nav-left">
                      <Icon size={18} />
                      <span>{item.label}</span>
                    </span>
                  </button>
                );
              })}
            </nav>
          </>
        )}
      </div>

      <div className="puyo-sidebar-card">
        <div style={{ fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.08em', opacity: 0.85, textTransform: 'uppercase' }}>
          Barangay Potrero
        </div>
        <div className="puyo-sidebar-stat">50 Orgs</div>
        <div style={{ fontSize: '0.78rem', opacity: 0.9, marginTop: 4 }}>
          Serving youth leaders since 2010
        </div>
      </div>
    </aside>
  );
}