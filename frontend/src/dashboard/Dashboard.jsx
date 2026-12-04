import { useCallback, useEffect, useState } from 'react';
import {
  Sparkles,
  ShieldCheck,
  RefreshCw,
  ArrowUpRight,
  Clock,
  FolderKanban,
  Wallet,
  Package,
  CalendarDays,
} from 'lucide-react';
import './dashboard.css';
import Sidebar from './Sidebar';
import DashboardHeader from './DashboardHeader';
import MoneySnapshot from './MoneySnapshot';
import RequestsApproval from './RequestsApproval';
import InventoryOverview from './InventoryOverview';
import DocumentsOverview from './DocumentsOverview';
import InventoryManager from './InventoryManager';
import FinancialManager from './FinancialManager';
import SecretariatLibrary from './SecretariatLibrary';
import OrganizationRoster from './OrganizationRoster';
import RolesAccess from './RolesAccess';
import AccountSettings from './AccountSettings';
import { inventoryService } from '../services/inventoryService';
import { useAuth } from '../context/AuthContext';
import { canAccessNav, getDefaultNavForRole, normalizeRole } from '../utils/roleAccess';
import puyoCommunityPhoto from '../assets/puyocover.jpg';

export default function Dashboard() {
  const { user, logout, updateUser } = useAuth();
  const role = normalizeRole(user?.role);

  const [activeNav, setActiveNav] = useState(() => getDefaultNavForRole(role));
  const [searchQuery, setSearchQuery] = useState('');
  const [pendingNotifCount, setPendingNotifCount] = useState(0);
  const [refreshTick, setRefreshTick] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const handleSelectNav = useCallback(
    (nextNav) => {
      const target = canAccessNav(role, nextNav) ? nextNav : getDefaultNavForRole(role);
      setActiveNav(target);
      setMobileMenuOpen(false);
    },
    [role]
  );

  const currentNav = canAccessNav(role, activeNav) ? activeNav : getDefaultNavForRole(role);

  const refreshPendingCount = useCallback(async () => {
    if (!canAccessNav(role, 'requests')) return;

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
  }, [role]);

  const triggerManualSync = () => {
    setIsSyncing(true);
    setRefreshTick((prev) => prev + 1);
    setTimeout(() => setIsSyncing(false), 650);
  };

  useEffect(() => {
    setActiveNav((prev) => (canAccessNav(role, prev) ? prev : getDefaultNavForRole(role)));
    setMobileMenuOpen(false);
  }, [role, user?.username]);

  useEffect(() => {
    refreshPendingCount();
  }, [refreshPendingCount, currentNav, refreshTick]);

  useEffect(() => {
    const handleWakeOrFocus = () => {
      if (document.visibilityState === 'visible') {
        refreshPendingCount();
      }
    };

    document.addEventListener('visibilitychange', handleWakeOrFocus);
    window.addEventListener('focus', handleWakeOrFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleWakeOrFocus);
      window.removeEventListener('focus', handleWakeOrFocus);
    };
  }, [refreshPendingCount]);

  const displayName = user?.name || user?.fullName || user?.username || 'Officer';
  const formattedDate = new Intl.DateTimeFormat('en-PH', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  const renderPageContent = () => {
    const pageMap = {
      inventory: <InventoryManager key={`inv-${refreshTick}`} searchQuery={searchQuery} />,
      financial: <FinancialManager key={`fin-${refreshTick}`} searchQuery={searchQuery} />,
      documents: <SecretariatLibrary key={`doc-${refreshTick}`} searchQuery={searchQuery} />,
      settings: (
        <AccountSettings
          key={`settings-${refreshTick}`}
          user={user}
          updateUser={updateUser}
        />
      ),
    };

    if (role === 'OVERALL') {
      pageMap.requests = (
        <RequestsApproval
          key={`req-${refreshTick}`}
          searchQuery={searchQuery}
          onPendingCountChange={setPendingNotifCount}
        />
      );
      pageMap.organizations = <OrganizationRoster key={`org-${refreshTick}`} />;
      pageMap.roles = <RolesAccess key={`roles-${refreshTick}`} user={user} />;
    }

    if (currentNav === 'home' && role === 'OVERALL') {
      return (
        <div className="puyo-stage">
          {/* Architectural Split Hero Showcase */}
          <section className="puyo-showcase">
            <div className="puyo-showcase-orb puyo-showcase-orb--one" aria-hidden="true" />
            <div className="puyo-showcase-orb puyo-showcase-orb--two" aria-hidden="true" />

            <div className="puyo-showcase-left">
              <div className="puyo-showcase-topstrip">
                <span className="puyo-kicker-badge">
                  <Sparkles size={13} />
                  <span>Potrero United Youth Organization</span>
                </span>
                <span className="puyo-date-chip">
                  <CalendarDays size={13} />
                  <span>{formattedDate}</span>
                </span>
              </div>

              <h1 className="puyo-showcase-title">
                Mabuhay, <span className="puyo-gold-underline">{displayName}</span>
              </h1>

              <p className="puyo-showcase-lead">
                Command center for PUYO finances, logistics inventory, member approvals, and
                secretariat archives across Barangay Potrero.
              </p>

              {/* Integrated Command Dock */}
              <div className="puyo-command-dock">
                <button
                  type="button"
                  onClick={() => handleSelectNav('requests')}
                  className="puyo-dock-btn puyo-dock-btn--primary"
                >
                  <Clock size={15} />
                  <span>Approvals</span>
                  {pendingNotifCount > 0 && (
                    <span className="puyo-dock-counter">{pendingNotifCount}</span>
                  )}
                  <ArrowUpRight size={14} />
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectNav('financial')}
                  className="puyo-dock-btn"
                >
                  <Wallet size={15} />
                  <span>Treasury</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectNav('inventory')}
                  className="puyo-dock-btn"
                >
                  <Package size={15} />
                  <span>Inventory</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectNav('documents')}
                  className="puyo-dock-btn"
                >
                  <FolderKanban size={15} />
                  <span>Records</span>
                </button>

                <button
                  type="button"
                  onClick={triggerManualSync}
                  className={`puyo-dock-sync ${isSyncing ? 'is-spinning' : ''}`}
                  title="Sync workspace data"
                  aria-label="Sync workspace data"
                >
                  <RefreshCw size={15} />
                </button>
              </div>
            </div>

            {/* Framed Community Portrait Card */}
            <div className="puyo-showcase-right">
              <div className="puyo-portrait-stack">
                <div className="puyo-portrait-backplate" aria-hidden="true" />
                <div className="puyo-portrait-card">
                  <img
                    src={puyoCommunityPhoto}
                    alt="Potrero United Youth Organization community"
                    className="puyo-portrait-img"
                  />
                  <div className="puyo-portrait-gradient" />

                  <div className="puyo-portrait-overlay-top">
                    <span className="puyo-access-pill">
                      <ShieldCheck size={13} />
                      <span>{role}</span>
                    </span>
                  </div>

                  <div className="puyo-portrait-overlay-bottom">
                    <div>
                      <div className="puyo-portrait-location">Barangay Potrero, Malabon</div>
                      <div className="puyo-portrait-caption">Youth Leadership &amp; Service</div>
                    </div>
                    <div className="puyo-pending-ring">
                      <span className="puyo-pending-ring-val">{pendingNotifCount}</span>
                      <span className="puyo-pending-ring-lbl">Queue</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Financial Pulse */}
          <section className="puyo-section-block">
            <MoneySnapshot onNavigate={handleSelectNav} />
          </section>

          {/* Asymmetrical Operations Grid */}
          <section className="puyo-asym-bento">
            <div className="puyo-surface puyo-surface--gold-edge">
              <RequestsApproval
                searchQuery={searchQuery}
                onPendingCountChange={setPendingNotifCount}
                preview
                onViewAll={() => handleSelectNav('requests')}
              />
            </div>

            <div className="puyo-surface puyo-surface--blue-edge">
              <InventoryOverview
                preview
                onOpenInventory={() => handleSelectNav('inventory')}
              />
            </div>
          </section>

          {/* Secretariat Archive Strip */}
          <section className="puyo-surface puyo-surface--emerald-edge">
            <DocumentsOverview onNavigate={handleSelectNav} />
          </section>
        </div>
      );
    }

    return pageMap[currentNav] || pageMap[getDefaultNavForRole(role)] || pageMap.documents;
  };

  return (
    <div className={`puyo-shell ${mobileMenuOpen ? 'puyo-mobile-nav-open' : ''}`}>
      <div
        className="puyo-mobile-backdrop"
        onClick={() => setMobileMenuOpen(false)}
        aria-hidden="true"
      />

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

        {renderPageContent()}
      </main>
    </div>
  );
}