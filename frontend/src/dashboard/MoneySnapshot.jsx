import { useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { financialService } from '../services/financialService';

function formatCurrency(value) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
  }).format(Number(value) || 0);
}

function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });
}

export default function MoneySnapshot({ onNavigate }) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    financialService.getOverview()
      .then((data) => {
        if (active) setRecords(Array.isArray(data?.records) ? data.records.slice(0, 2) : []);
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Unable to load financial records.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="puyo-card">
      <div className="puyo-section-head">
        <div>
          <h2 className="puyo-section-title">Recent financial records</h2>
          <p className="puyo-section-sub">A quick look at the latest entries.</p>
        </div>
        <button
          type="button"
          className="puyo-link-btn"
          onClick={() => onNavigate && onNavigate('financial')}
        >
          View all <ArrowRight size={14} />
        </button>
      </div>

      {loading ? (
        <p className="puyo-section-sub">Loading financial records...</p>
      ) : error ? (
        <p role="status" style={{ margin: 0, color: '#991b1b', fontSize: '0.84rem' }}>{error}</p>
      ) : records.length === 0 ? (
        <p className="puyo-section-sub">No financial records yet.</p>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10 }}>
          {records.map((record) => {
            const isIncome = String(record.flow_type || '').toLowerCase() === 'income';
            const Icon = isIncome ? ArrowDownLeft : ArrowUpRight;

            return (
              <article
                key={record.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '12px 14px',
                  border: '1px solid #e2e8f0',
                  borderRadius: 14,
                  background: '#f8fafc',
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: 38,
                    height: 38,
                    flexShrink: 0,
                    display: 'grid',
                    placeItems: 'center',
                    borderRadius: 12,
                    color: isIncome ? '#047857' : '#b45309',
                    background: isIncome ? '#d1fae5' : '#fef3c7',
                  }}
                >
                  <Icon size={18} />
                </span>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ color: '#0f172a', fontSize: '0.86rem', fontWeight: 750, overflowWrap: 'anywhere' }}>
                    {record.description || record.entry_category || 'Financial entry'}
                  </div>
                  <div style={{ color: '#64748b', fontSize: '0.74rem', marginTop: 3 }}>
                    {[record.project_name, formatDate(record.entry_date)].filter(Boolean).join(' · ')}
                  </div>
                </div>
                <strong style={{ color: isIncome ? '#047857' : '#334155', fontSize: '0.84rem', whiteSpace: 'nowrap' }}>
                  {formatCurrency(record.amount)}
                </strong>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
