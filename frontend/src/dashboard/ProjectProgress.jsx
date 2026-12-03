import React from 'react';
import { ArrowRight } from 'lucide-react';

const PROJECTS = [
  {
    name: 'Community outreach program',
    status: 'On track',
    percent: 75,
    color: 'linear-gradient(90deg, #1649b8, #3b82f6)',
    badgeClass: 'pill-approved',
  },
  {
    name: 'Leadership development summit',
    status: 'On track',
    percent: 48,
    color: 'linear-gradient(90deg, #4f46e5, #818cf8)',
    badgeClass: 'pill-approved',
  },
  {
    name: 'Resource mobilization drive',
    status: 'At risk',
    percent: 32,
    color: 'linear-gradient(90deg, #d97706, #f5b82e)',
    badgeClass: 'pill-risk',
  },
];

export default function ProjectProgress() {
  return (
    <div className="puyo-card">
      <div className="puyo-section-head">
        <div>
          <h2 className="puyo-section-title">Project progress</h2>
          <p className="puyo-section-sub">A quick look at what your teams are building.</p>
        </div>
        <button type="button" className="puyo-link-btn">
          All projects <ArrowRight size={14} />
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {PROJECTS.map((proj) => (
          <div key={proj.name}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6, gap: 8 }}>
              <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>
                {proj.name}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className={`puyo-pill ${proj.badgeClass}`}>{proj.status}</span>
                <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0c1f4a', minWidth: 34, textAlign: 'right' }}>
                  {proj.percent}%
                </span>
              </div>
            </div>
            <div className="puyo-progress-track">
              <div
                className="puyo-progress-fill"
                style={{ width: `${proj.percent}%`, background: proj.color }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}