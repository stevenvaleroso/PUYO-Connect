import React, { useEffect, useState } from 'react';
import { Wallet, Package, FolderKanban, ClipboardCheck } from 'lucide-react';
import { dashboardService } from '../../services/dashboardService';

const formatCurrency = (amount) =>
  new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
  }).format(Number(amount || 0));

export default function SummaryCards({ refreshTrigger = 0 }) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadSummary() {
      try {
        setLoading(true);
        const data = await dashboardService.getSummary();
        if (isMounted) setSummary(data);
      } catch (err) {
        console.error('Summary fetch error:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadSummary();
    return () => {
      isMounted = false;
    };
  }, [refreshTrigger]);

  const kpis = [
    {
      label: 'Available funds',
      value: summary ? formatCurrency(summary.availableFunds) : '—',
      sub: summary
        ? `${formatCurrency(summary.monthlySpent)} spent this month`
        : 'Loading treasury...',
      icon: Wallet,
      iconBg: '#e0eaff',
      iconColor: '#1649b8',
    },
    {
      label: 'Inventory items',
      value: summary ? String(summary.totalInventory) : '—',
      sub: summary
        ? `${summary.availableInventory} available • ${summary.borrowedInventory} borrowed`
        : 'Loading equipment...',
      icon: Package,
      iconBg: '#ede9fe',
      iconColor: '#6d28d9',
    },
    {
      label: 'Active projects',
      value: summary ? String(summary.activeProjects).padStart(2, '0') : '—',
      sub: summary
        ? `${summary.onTrackProjects} on track • ${summary.attentionProjects} need attention`
        : 'Loading projects...',
      icon: FolderKanban,
      iconBg: '#dcfce7',
      iconColor: '#047857',
    },
    {
      label: 'Pending requests',
      value: summary ? String(summary.pendingRequests).padStart(2, '0') : '—',
      sub: summary
        ? `${summary.urgentReviews} need your executive review`
        : 'Loading approvals...',
      icon: ClipboardCheck,
      iconBg: '#fef3c7',
      iconColor: '#b45309',
    },
  ];

  return (
    <section className="puyo-kpi-grid">
      {kpis.map((kpi) => {
        const Icon = kpi.icon;
        return (
          <div
            key={kpi.label}
            className="puyo-kpi-card"
            style={{ opacity: loading ? 0.72 : 1 }}
          >
            <div className="puyo-kpi-top">
              <span className="puyo-kpi-label">{kpi.label}</span>
              <span
                className="puyo-kpi-icon"
                style={{ backgroundColor: kpi.iconBg, color: kpi.iconColor }}
              >
                <Icon size={18} />
              </span>
            </div>
            <div className="puyo-kpi-value">{kpi.value}</div>
            <div className="puyo-kpi-sub">{kpi.sub}</div>
          </div>
        );
      })}
    </section>
  );
}