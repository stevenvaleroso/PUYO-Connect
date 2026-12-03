import React from 'react';
import { FileText, Download, ArrowRight, CalendarCheck } from 'lucide-react';

export default function ReportsSection() {
  return (
    <section className="puyo-reports-banner">
      <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 16,
            background: 'linear-gradient(135deg, #1649b8 0%, #5b46e8 100%)',
            color: '#ffffff',
            display: 'grid',
            placeItems: 'center',
            fontWeight: 800,
            fontSize: '0.85rem',
            flexShrink: 0,
            boxShadow: '0 10px 20px -6px rgba(22, 73, 184, 0.45)',
          }}
        >
          <FileText size={24} />
        </div>

        <div>
          <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#0c1f4a' }}>
            Reports, ready without the extra work.
          </h3>
          <p style={{ margin: '4px 0 10px', fontSize: '0.84rem', color: '#5b6b88' }}>
            Automatically create a monthly PDF of money, inventory, and project updates for executive review.
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <span className="puyo-pill pill-approved">
              <CalendarCheck size={13} /> Schedule active
            </span>
            <span style={{ fontSize: '0.76rem', fontWeight: 600, color: '#64748b' }}>
              Next automated run: 1st of next month • 8:00 AM
            </span>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flexShrink: 0 }}>
        <button type="button" className="puyo-btn-primary">
          <Download size={16} /> Download latest PDF
        </button>
        <button type="button" className="puyo-btn-secondary">
          Manage reports <ArrowRight size={15} />
        </button>
      </div>
    </section>
  );
}