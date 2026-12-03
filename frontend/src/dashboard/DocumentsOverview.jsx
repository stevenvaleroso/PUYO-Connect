import React, { useEffect, useState } from 'react';
import { FileCheck2, ArrowRight, Clock } from 'lucide-react';
import { fetchFromBackend } from '../services/overviewService';

function extractList(payload, key) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.[key])) return payload[key];
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

export default function DocumentsOverview({ onNavigate }) {
  const [docs, setDocs] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError('');
      try {
        const [docPayload, actPayload] = await Promise.all([
          fetchFromBackend('/documents?limit=2'),
          fetchFromBackend('/activities?limit=2'),
        ]);
        if (!active) return;

        setDocs(extractList(docPayload, 'documents').slice(0, 2));
        setActivities(extractList(actPayload, 'activities').slice(0, 2));
      } catch (err) {
        if (!active) return;
        setError(err?.message || 'Unable to load overview records.');
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, []);

  const visibleDocs = docs.slice(0, 2);
  const visibleActivities = activities.slice(0, 2);

  return (
    <section className="puyo-grid-asym">
      <div className="puyo-card">
        <div className="puyo-section-head">
          <div>
            <h2 className="puyo-section-title">Documents</h2>
            <p className="puyo-section-sub">View-only records from backend (up to 2).</p>
          </div>
          <button
            type="button"
            className="puyo-link-btn"
            onClick={() => onNavigate && onNavigate('documents')}
          >
            View all <ArrowRight size={14} />
          </button>
        </div>

        {loading ? (
          <div style={{ fontSize: '0.84rem', color: '#64748b' }}>Loading documents...</div>
        ) : error ? (
          <div style={{ fontSize: '0.84rem', color: '#991b1b' }}>{error}</div>
        ) : visibleDocs.length === 0 ? (
          <div style={{ fontSize: '0.84rem', color: '#64748b' }}>No documents found.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {visibleDocs.map((doc, idx) => (
              <div
                key={doc.id ?? idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 14px',
                  borderRadius: 14,
                  background: '#f6f9ff',
                  border: '1px solid #e3ecfc',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      background: '#e0eaff',
                      color: '#1649b8',
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <FileCheck2 size={18} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#0f172a' }}>
                      {doc.title || doc.file_name || doc.original_name}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                      {doc.meta || doc.category || doc.doc_type || doc.uploaded_by}
                    </div>
                  </div>
                </div>

                {(doc.tag || doc.doc_type) && (
                  <span className="puyo-pill pill-completed">{doc.tag || doc.doc_type}</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="puyo-card">
        <div className="puyo-section-head">
          <div>
            <h2 className="puyo-section-title">Recent activity</h2>
            <p className="puyo-section-sub">View-only activity log (up to 2).</p>
          </div>
          <button
            type="button"
            className="puyo-link-btn"
            onClick={() => onNavigate && onNavigate('activity')}
          >
            View log <ArrowRight size={14} />
          </button>
        </div>

        {loading ? (
          <div style={{ fontSize: '0.84rem', color: '#64748b' }}>Loading activity...</div>
        ) : error ? (
          <div style={{ fontSize: '0.84rem', color: '#991b1b' }}>{error}</div>
        ) : visibleActivities.length === 0 ? (
          <div style={{ fontSize: '0.84rem', color: '#64748b' }}>No recent activity found.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {visibleActivities.map((act, idx) => (
              <div
                key={act.id ?? idx}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                  paddingBottom: idx !== visibleActivities.length - 1 ? 12 : 0,
                  borderBottom: idx !== visibleActivities.length - 1 ? '1px solid #eff4fc' : 'none',
                }}
              >
                <div
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 8,
                    background: '#fef6df',
                    color: '#b45309',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                    marginTop: 2,
                  }}
                >
                  <Clock size={14} />
                </div>
                <div>
                  <div style={{ fontSize: '0.83rem', fontWeight: 600, color: '#1e293b', lineHeight: 1.4 }}>
                    {act.text || act.description || act.message}
                  </div>
                  <div style={{ fontSize: '0.73rem', color: '#64748b', marginTop: 2 }}>
                    {act.time || act.created_at}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}