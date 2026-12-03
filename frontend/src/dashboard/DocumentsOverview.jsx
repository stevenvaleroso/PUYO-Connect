import React from 'react';
import { Upload, FileCheck2, ArrowRight, Clock } from 'lucide-react';

const DOCS = [
  {
    title: 'PUYO General Assembly Minutes.pdf',
    meta: 'Secretariat • Updated 2 days ago',
    tag: 'Governance',
  },
  {
    title: 'Youth Outreach Budget Breakdown.xlsx',
    meta: 'Treasury • Updated 5 days ago',
    tag: 'Finance',
  },
  {
    title: 'Barangay Potrero Partnership MOA.pdf',
    meta: 'Executive Board • Verified',
    tag: 'Legal',
  },
];

const ACTIVITIES = [
  {
    text: 'Joshua Reyes requested 50 outreach kits & 2 folding tables',
    time: '18 mins ago',
  },
  {
    text: 'Edmar Calbayar approved Community Outreach disbursement',
    time: '2 hours ago',
  },
  {
    text: 'Carlo Garcia returned 1 laptop and 1 projector to storage',
    time: 'Yesterday, 4:30 PM',
  },
];

export default function DocumentsOverview() {
  return (
    <section className="puyo-grid-asym">
      <div className="puyo-card">
        <div className="puyo-section-head">
          <div>
            <h2 className="puyo-section-title">Documents</h2>
            <p className="puyo-section-sub">Official resolutions, MOAs, and financial records.</p>
          </div>
          <button type="button" className="puyo-btn-primary" style={{ padding: '8px 14px', fontSize: '0.8rem' }}>
            <Upload size={15} /> Upload document
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {DOCS.map((doc) => (
            <div
              key={doc.title}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 14px',
                borderRadius: 14,
                background: '#f6f9ff',
                border: '1px solid #e3ecfc',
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
                  }}
                >
                  <FileCheck2 size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#0f172a' }}>
                    {doc.title}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                    {doc.meta}
                  </div>
                </div>
              </div>

              <span className="puyo-pill pill-completed">{doc.tag}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="puyo-card">
        <div className="puyo-section-head">
          <div>
            <h2 className="puyo-section-title">Recent activity</h2>
            <p className="puyo-section-sub">Live log across committees.</p>
          </div>
          <button type="button" className="puyo-link-btn">
            View log <ArrowRight size={14} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {ACTIVITIES.map((act, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
                paddingBottom: 12,
                borderBottom: idx !== ACTIVITIES.length - 1 ? '1px solid #eff4fc' : 'none',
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
                  {act.text}
                </div>
                <div style={{ fontSize: '0.73rem', color: '#64748b', marginTop: 2 }}>
                  {act.time}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}