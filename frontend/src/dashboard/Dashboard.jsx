import React, { useCallback, useEffect, useState } from 'react';
import './dashboard.css';
import Sidebar from './Sidebar';
import DashboardHeader from './DashboardHeader';
import SummaryCards from './SummaryCards';
import MoneySnapshot from './MoneySnapshot';
import ProjectProgress from './ProjectProgress';
import RequestsApproval from './RequestsApproval';
import InventoryOverview from './InventoryOverview';
import ReportsSection from './ReportsSection';
import DocumentsOverview from './DocumentsOverview';
import InventoryManager from './InventoryManager';
import FinancialManager from './FinancialManager';
import SecretariatLibrary from './SecretariatLibrary';
import OrganizationPage from './OrganizationPage';
import { inventoryService } from '../services/inventoryService';
import puyoCommunityPhoto from '../assets/puyocover.jpg';

export default function Dashboard() {
  const [activeNav, setActiveNav] = useState('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [pendingNotifCount, setPendingNotifCount] = useState(0);
  const [refreshTick, setRefreshTick] = useState(0);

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
  }, [refreshPendingCount, activeNav, refreshTick]);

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

  return (
    <div className="puyo-shell">
      <Sidebar
        activeNav={activeNav}
        onSelectNav={setActiveNav}
        pendingNotifCount={pendingNotifCount}
      />

      <main className="puyo-main">
        <DashboardHeader
          activeNav={activeNav}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />

        {activeNav === 'inventory' ? (
          <InventoryManager key={`inv-${refreshTick}`} />
        ) : activeNav === 'financial' ? (
          <FinancialManager key={`fin-${refreshTick}`} searchQuery={searchQuery} />
        ) : activeNav === 'requests' ? (
          <RequestsApproval
            key={`req-${refreshTick}`}
            searchQuery={searchQuery}
            onPendingCountChange={setPendingNotifCount}
          />
        ) : activeNav === 'documents' ? (
          <SecretariatLibrary key={`doc-${refreshTick}`} searchQuery={searchQuery} />
        ) : activeNav === 'organizations' ? (
          <OrganizationPage key={`org-${refreshTick}`} />
        ) : (
          <>
            {/* Hero Banner with Organization Photo */}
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

            {/* 4 KPI Summary Cards */}
            <SummaryCards />

            {/* Row 1: Money Snapshot + Project Progress */}
            <section className="puyo-grid-2">
              <MoneySnapshot />
              <ProjectProgress />
            </section>

            {/* Row 2: Requests & Approvals + Inventory Check */}
            <section className="puyo-grid-asym">
              <RequestsApproval
                searchQuery={searchQuery}
                onPendingCountChange={setPendingNotifCount}
              />
              <InventoryOverview onOpenFullInventory={() => setActiveNav('inventory')} />
            </section>

            {/* Row 3: Automated Monthly Reports */}
            <ReportsSection />

            {/* Row 4: Documents & Recent Activity */}
            <DocumentsOverview onOpenLibrary={() => setActiveNav('documents')} />
          </>
        )}
      </main>
    </div>
  );
}