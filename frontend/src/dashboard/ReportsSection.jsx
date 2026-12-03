import React, { useEffect, useState } from 'react';
import { FileText, ArrowRight, CalendarCheck } from 'lucide-react';
import { fetchFromBackend } from '../services/overviewService';

export default function ReportsSection({ onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError('');
      try {
        const res = await fetchFromBackend('/reports/summary');
        if (!active) return;
        setData(res);
      } catch (err) {
        if (!active) return;
        setError(err?.message || 'Unable to load report status.');
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, []);

  const rawReports = Array.isArray(data?.reports)
    ? data.reports
    : Array.isArray(data?.data)
      ? data.data
      : [];
  const visibleReports = rawReports.slice(0, 2);
  const scheduleLabel = data?.scheduleLabel || data?.schedule_status || 'Schedule status';
  const nextRun = data?.nextRunText || data?.next_run || '';

  return (
    <section className="puyo-reports-banner">
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: 16,
            background: 'linear-gradient(135deg, #1649b8 0%, #5b46e8 100%)',
            color: '#ffffff',
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
          }}
        >
          <FileText size={22} />
        </div>

        <div>
          <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#0c1f4a' }}>
            Reports overview (view only)
          </h3>

          {loading ? (
            <p style={{ margin: '6px 0 0', fontSize: '0.84rem', color: '#64748b' }}>
              Loading report summary...
            </p>
          ) : error ? (
            <p style={{ margin: '6px 0 0', fontSize: '0.84rem', color: '#991b1b' }}>
              {error}
            </p>
          ) : (
            <>
              <p style={{ margin: '4px 0 10px', fontSize: '0.84rem', color: '#5b6b88' }}>
                {data?.description || 'View-only summary of recent reports (up to 2).'}
              </p>

              {visibleReports.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 10 }}>
                  {visibleReports.map((rep, idx) => (
                    <div
                      key={rep.id ?? idx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        color: '#0f172a',
                        background: '#f8faff',
                        padding: '6px 10px',
                        borderRadius: 8,
                        border: '1px solid #e3ecfc',
                      }}
                    >
                      <span>{rep.title || rep.name}</span>
                      {rep.status && <span className="puyo-pill pill-approved">{rep.status}</span>}
                    </div>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span className="puyo-pill pill-approved">
                  <CalendarCheck size={13} /> {scheduleLabel}
                </span>
                {nextRun && (
                  <span style={{ fontSize: '0.76rem', fontWeight: 600, color: '#64748b' }}>
                    {nextRun}
                  </span>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
        <button
          type="button"
          className="puyo-btn-secondary"
          onClick={() => onNavigate && onNavigate('reports')}
        >
          View reports <ArrowRight size={15} />
        </button>
      </div>
    </section>
  );
}