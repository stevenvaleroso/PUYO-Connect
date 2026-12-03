import React from 'react';
import { Search, Bell, ChevronDown } from 'lucide-react';

const TITLES = {
  home: 'Home',
  money: 'Money & Treasury',
  inventory: 'Equipment Inventory',
  projects: 'Community Projects',
  requests: 'Requests & Approvals',
  documents: 'Organization Documents',
  organizations: 'Partner Organizations',
  reports: 'Reports & PDFs',
  roles: 'Roles & Access',
  settings: 'System Settings',
};

export default function DashboardHeader({ activeNav, searchQuery, onSearchChange }) {
  return (
    <header className="puyo-topbar">
      <div className="puyo-page-title">
        <span>{TITLES[activeNav] || 'Dashboard'}</span>
        <span className="puyo-est-pill">Executive Hub</span>
      </div>

      <div className="puyo-search-box">
        <Search size={16} color="#64748b" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search records, projects, or documents..."
        />
      </div>

      <div className="puyo-topbar-actions">
        <button type="button" className="puyo-icon-btn" aria-label="Notifications">
          <Bell size={18} />
          <span className="puyo-notif-dot" />
        </button>

        <div className="puyo-profile-pill">
          <div className="puyo-avatar">EC</div>
          <div>
            <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#0f172a', lineHeight: 1.2 }}>
              Edmar Calbayar
            </div>
            <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#5b6b88' }}>
              Executive Director
            </div>
          </div>
          <ChevronDown size={15} color="#64748b" />
        </div>
      </div>
    </header>
  );
}