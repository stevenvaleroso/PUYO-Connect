import { useEffect, useState } from 'react';
import { ArrowRight, FileCheck2 } from 'lucide-react';
import { fetchFromBackend } from '../services/overviewService';

function extractDocuments(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.documents)) return payload.documents;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

export default function DocumentsOverview({ onNavigate }) {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    fetchFromBackend('/documents?limit=2')
      .then((payload) => {
        if (active) setDocuments(extractDocuments(payload).slice(0, 2));
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Unable to load documents.');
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
          <h2 className="puyo-section-title">Organization documents</h2>
          <p className="puyo-section-sub">Two recent records for a quick preview.</p>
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
        <p className="puyo-section-sub">Loading documents...</p>
      ) : error ? (
        <p role="status" style={{ margin: 0, color: '#991b1b', fontSize: '0.84rem' }}>{error}</p>
      ) : documents.length === 0 ? (
        <p className="puyo-section-sub">No documents found.</p>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10 }}>
          {documents.map((document, index) => (
            <article
              key={document.id ?? index}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                minWidth: 0,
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
                  background: '#e0eaff',
                  color: '#1649b8',
                }}
              >
                <FileCheck2 size={18} />
              </span>
              <div style={{ minWidth: 0 }}>
                <div style={{ color: '#0f172a', fontSize: '0.86rem', fontWeight: 750, overflowWrap: 'anywhere' }}>
                  {document.title || document.file_name || document.original_name || 'Untitled document'}
                </div>
                <div style={{ color: '#64748b', fontSize: '0.74rem', marginTop: 3 }}>
                  {document.meta || document.category || document.doc_type || document.uploaded_by || 'Organization record'}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
