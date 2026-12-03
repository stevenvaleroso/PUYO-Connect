import React, { useCallback, useEffect, useState } from 'react';
import './dashboard.css';
import Sidebar from './Sidebar';
import DashboardHeader from './DashboardHeader';
import SummaryCards from './SummaryCards';
import MoneySnapshot from './MoneySnapshot';
import RequestsApproval from './RequestsApproval';
import InventoryOverview from './InventoryOverview';
import ReportsSection from './ReportsSection';
import DocumentsOverview from './DocumentsOverview';
import InventoryManager from './InventoryManager';
import FinancialManager from './FinancialManager';
import SecretariatLibrary from './SecretariatLibrary';
import OrganizationPage from './OrganizationPage';
import { inventoryService } from '../services/inventoryService';
import { useAuth } from '../context/AuthContext';
import { canAccessNav, getDefaultNavForRole, normalizeRole } from '../utils/roleAccess';
import puyoCommunityPhoto from '../assets/puyocover.jpg';

function OverallOnlyView({ title, subtitle }) {
  return (
    <section className="puyo-card">
      <h2 className="puyo-section-title" style={{ margin: 0 }}>{title}</h2>
      <p className="puyo-section-sub" style={{ marginTop: 6 }}>{subtitle}</p>
    </section>
  );
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const role = normalizeRole(user?.role);

  const [activeNav, setActiveNav] = useState(() => getDefaultNavForRole(role));
  const [searchQuery, setSearchQuery] = useState('');
  const [pendingNotifCount, setPendingNotifCount] = useState(0);
  const [refreshTick, setRefreshTick] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const nextDefault = getDefaultNavForRole(role);
    setActiveNav((prev) => (canAccessNav(role, prev) ? prev : nextDefault));
    setMobileMenuOpen(false);
  }, [role, user?.username]);

  const handleSelectNav = useCallback(
    (nextNav) => {
      if (canAccessNav(role, nextNav)) {
        setActiveNav(nextNav);
      } else {
        setActiveNav(getDefaultNavForRole(role));
      }
      setMobileMenuOpen(false);
    },
    [role]
  );

  const currentNav = canAccessNav(role, activeNav) ? activeNav : getDefaultNavForRole(role);

  const refreshPendingCount = useCallback(async () => {
    try {
      const data = await inventoryService.getOverview();
      const reqPending = (data.requestItems || []).filter(
        (r) => String(r.status || '').toLowerCase() === 'pending'
      ).length;
      const retPending = (data.retrievalItems || []).filter(
        (r) => String(r.status || '').toLowerCase() === 'pending'
      ).length;
      setPendingNotifCount(data.pendingNotificationsCount ?? reqPending + retPending);
    } catch {
      // Keep existing badge count on transient fetch error
    }
  }, []);

  useEffect(() => {
    refreshPendingCount();
  }, [refreshPendingCount, currentNav, refreshTick]);

  // Trigger a data refresh when waking from sleep or switching back to the tab
  useEffect(() => {
    const handleWakeOrFocus = () => {
      if (document.visibilityState === 'visible') {
        setRefreshTick((prev) => prev + 1);
      }
    };

    document.addEventListener('visibilitychange', handleWakeOrFocus);
    window.addEventListener('focus', handleWakeOrFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleWakeOrFocus);
      window.removeEventListener('focus', handleWakeOrFocus);
    };
  }, []);

  const renderRolePageContent = () => {
    if (currentNav === 'inventory') {
      return <InventoryManager key={`inv-${refreshTick}`} searchQuery={searchQuery} />;
    }

    if (currentNav === 'financial') {
      return <FinancialManager key={`fin-${refreshTick}`} searchQuery={searchQuery} />;
    }

    if (currentNav === 'documents') {
      return <SecretariatLibrary key={`doc-${refreshTick}`} searchQuery={searchQuery} />;
    }

    if (currentNav === 'requests' && role === 'OVERALL') {
      return (
        <RequestsApproval
          key={`req-${refreshTick}`}
          searchQuery={searchQuery}
          onPendingCountChange={setPendingNotifCount}
        />
      );
    }

    if (currentNav === 'organizations' && role === 'OVERALL') {
      return <OrganizationPage key={`org-${refreshTick}`} />;
    }

    if (currentNav === 'executive-directory' && role === 'OVERALL') {
      return (
        <OverallOnlyView
          key={`exec-${refreshTick}`}
          title="Executive Directory"
          subtitle="OVERALL access view for Barangay Potrero youth executive officers."
        />
      );
    }

    if (currentNav === 'sk-chair' && role === 'OVERALL') {
      return (
        <OverallOnlyView
          key={`sk-${refreshTick}`}
          title="SK Chair"
          subtitle="OVERALL access view for Sangguniang Kabataan Chair coordination."
        />
      );
    }

    if (currentNav === 'home' && role === 'OVERALL') {
      return (
        <>
          <section className="puyo-hero">
            <img
              src={puyoCommunityPhoto}
              alt="Potrero United Youth Organization Assembly"
              className="puyo-hero-bg"
            />
            <div className="puyo-hero-overlay" />

            <div className="puyo-hero-content">
              <div className="puyo-hero-kicker" />
              <h1 className="puyo-hero-title">Create. Volunteer. Inspire.</h1>
              <p className="puyo-hero-sub">
                PUYO (Potrero United Youth Organization) is the mother organization of youth organizations in Barangay Potrero, bringing together different youth groups to promote unity, leadership, volunteerism, community involvement, and youth development.
              </p>
            </div>

            <div className="puyo-hero-right">
              <div className="puyo-hero-photo-frame">
                <img
                  src={puyoCommunityPhoto}
                  alt="PUYO Youth Leaders"
                />
                <span className="puyo-hero-photo-tag">PUYO Youth Leaders</span>
              </div>

              <div className="puyo-hero-stat">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    marginBottom: 6,
                    opacity: 0.85,
                    fontSize: '0.75rem',
                    fontWeight: 700,
                  }}
                >
                  NETWORK
                </div>
                <div className="puyo-hero-stat-num">50</div>
                <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>youth organizations</div>
                <div style={{ fontSize: '0.74rem', opacity: 0.8, marginTop: 2 }}>
                  One connected community
                </div>
              </div>
            </div>
          </section>

          <SummaryCards />

          <MoneySnapshot />

          <section className="puyo-grid-asym">
            <RequestsApproval
              searchQuery={searchQuery}
              onPendingCountChange={setPendingNotifCount}
            />
            <InventoryOverview onOpenFullInventory={() => handleSelectNav('inventory')} />
          </section>

          <ReportsSection />

          <DocumentsOverview onOpenLibrary={() => handleSelectNav('documents')} />
        </>
      );
    }

    const fallbackNav = getDefaultNavForRole(role);
    if (fallbackNav === 'inventory') {
      return <InventoryManager key={`inv-fallback-${refreshTick}`} searchQuery={searchQuery} />;
    }
    if (fallbackNav === 'financial') {
      return <FinancialManager key={`fin-fallback-${refreshTick}`} searchQuery={searchQuery} />;
    }
    return <SecretariatLibrary key={`doc-fallback-${refreshTick}`} searchQuery={searchQuery} />;
  };

  return (
    <div className={`puyo-shell ${mobileMenuOpen ? 'puyo-mobile-nav-open' : ''}`}>
      <Sidebar
        activeNav={currentNav}
        onSelectNav={handleSelectNav}
        pendingNotifCount={pendingNotifCount}
        userRole={role}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <main className="puyo-main">
        <DashboardHeader
          activeNav={currentNav}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          user={user}
          role={role}
          onLogout={logout}
          onToggleMobileMenu={() => setMobileMenuOpen((prev) => !prev)}
        />

        {renderRolePageContent()}
      </main>
    </div>
  );
}