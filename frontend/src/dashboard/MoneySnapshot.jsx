import React from 'react';
import { ArrowRight } from 'lucide-react';

const ALLOCATIONS = [
  { label: 'Project programs', amount: '₱32,000', color: '#1649b8' },
  { label: 'Operations', amount: '₱12,500', color: '#6366f1' },
  { label: 'Administration', amount: '₱7,000', color: '#f5b82e' },
];

export default function MoneySnapshot() {
  return (
    <div className="puyo-card">
      <div className="puyo-section-head">
        <div>
          <h2 className="puyo-section-title">Financial Records</h2>
          <p className="puyo-section-sub">Manage budgets, expenses, and financial records.</p>
        </div>
        <button type="button" className="puyo-link-btn">
          View money <ArrowRight size={14} />
        </button>
      </div>

      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: '0.76rem', fontWeight: 600, color: '#64748b', marginBottom: 4 }}>
            Total budget
          </div>
          <div style={{ fontSize: '1.55rem', fontWeight: 800, color: '#0c1f4a' }}>
            ₱300,000
          </div>
        </div>

        <div>
          <div style={{ fontSize: '0.76rem', fontWeight: 600, color: '#64748b', marginBottom: 4 }}>
            Spent 
          </div>
          <div style={{ fontSize: '1.55rem', fontWeight: 800, color: '#1649b8' }}>
            ₱51,500
          </div>
        </div>

        <span
          style={{
            background: '#e0eaff',
            color: '#1649b8',
            fontWeight: 800,
            fontSize: '0.78rem',
            padding: '6px 12px',
            borderRadius: 10,
          }}
        >
          17.2% used
        </span>
      </div>

      <div className="puyo-progress-track" style={{ marginBottom: 18 }}>
        <div
          className="puyo-progress-fill"
          style={{
            width: '17.2%',
            background: 'linear-gradient(90deg, #1649b8 0%, #5b46e8 100%)',
          }}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, paddingTop: 12, borderTop: '1px solid #edf2fc' }}>
        {ALLOCATIONS.map((item) => (
          <div key={item.label}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.76rem', fontWeight: 600, color: '#5b6b88', marginBottom: 4 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: item.color }} />
              {item.label}
            </div>
            <div style={{ fontSize: '0.96rem', fontWeight: 800, color: '#0f172a' }}>
              {item.amount}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}