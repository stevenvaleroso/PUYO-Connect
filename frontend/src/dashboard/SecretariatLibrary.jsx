import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FileText,
  Upload,
  Search,
  ExternalLink,
  Download,
  Trash2,
  FolderOpen,
} from 'lucide-react';
import { documentService } from '../services/documentService';

const DOC_TYPES = [
  'Memo',
  'Minutes of Meeting (MOM)',
  'Solicitation Letter',
  'Donation Letter',
  'Partnership Letter',
  'Resolution / Policy',
  'Other Secretariat File',
];

const FILTER_TABS = ['All', ...DOC_TYPES];

const inputStyle = {
  padding: '8px 11px',
  borderRadius: '10px',
  border: '1px solid #cbd5e1',
  width: '100%',
  minWidth: 0,
  boxSizing: 'border-box',
  fontSize: '0.84rem',
  background: '#ffffff',
  color: '#0f172a',
};

const cardStyle = {
  padding: '16px',
  background: '#ffffff',
  borderRadius: '14px',
  border: '1px solid #e2e8f0',
};

function getInitialForm(docType = 'Memo') {
  return {
    doc_code: '',
    title: '',
    doc_type: docType,
    project_or_committee: 'General Secretariat',
    issued_by: '',
    document_date: new Date().toISOString().slice(0, 10),
    summary: '',
    file: null,
  };
}

function formatFileSize(bytes) {
  const num = Number(bytes) || 0;
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(1)} MB`;
}

export default function SecretariatLibrary() {
  const fileInputRef = useRef(null);

  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [activeType, setActiveType] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [form, setForm] = useState(() => getInitialForm('Memo'));

  const loadLibrary = async (typeFilter = activeType, queryText = searchQuery) => {
    setLoading(true);
    try {
      const data = await documentService.getDocuments({ type: typeFilter, q: queryText });
      setDocuments(Array.isArray(data?.documents) ? data.documents : []);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Failed to load secretariat documents.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLibrary(activeType, searchQuery);
  }, [activeType]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadLibrary(activeType, searchQuery);
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0] || null;
    setForm((prev) => ({ ...prev, file: selectedFile }));
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    setFeedback(null);

    if (!form.file) {
      setFeedback({ type: 'error', text: 'Select a document or image file before uploading.' });
      return;
    }

    const payload = new FormData();
    payload.append('doc_code', form.doc_code.trim());
    payload.append('title', form.title.trim());
    payload.append('doc_type', form.doc_type);
    payload.append('project_or_committee', form.project_or_committee.trim() || 'General Secretariat');
    payload.append('issued_by', form.issued_by.trim());
    payload.append('document_date', form.document_date);
    payload.append('summary', form.summary.trim());
    payload.append('file', form.file, form.file.name);

    setUploading(true);
    try {
      const result = await documentService.uploadDocument(payload);
      setFeedback({
        type: 'success',
        text: result?.message || 'Secretariat document added to the library.',
      });
      setForm(getInitialForm(form.doc_type));
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      await loadLibrary(activeType, searchQuery);
    } catch (err) {
      console.error('Secretariat upload failed:', err);
      setFeedback({
        type: 'error',
        text: err?.message || 'Upload failed. Check your connection, login session, or file type.',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (doc) => {
    setFeedback(null);
    try {
      await documentService.deleteDocument(doc.id);
      setFeedback({ type: 'success', text: `Deleted "${doc.title}".` });
      await loadLibrary(activeType, searchQuery);
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Could not delete document.' });
    }
  };

  const countsByType = useMemo(() => {
    return { All: documents.length };
  }, [documents]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', color: '#0f172a' }}>
      {feedback && (
        <div
          className="puyo-card"
          style={{
            padding: '10px 16px',
            borderLeft: `4px solid ${feedback.type === 'error' ? '#dc2626' : '#059669'}`,
            color: feedback.type === 'error' ? '#991b1b' : '#065f46',
            background: feedback.type === 'error' ? '#fef2f2' : '#ecfdf5',
            fontWeight: 700,
            fontSize: '0.84rem',
          }}
        >
          {feedback.text}
        </div>
      )}

      {/* HEADER & CATEGORY TABS */}
      <section className="puyo-card" style={cardStyle}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
            marginBottom: '12px',
          }}
        >
          <div>
            <h2 className="puyo-section-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FolderOpen size={18} /> Secretariat Document Library
            </h2>
            <p className="puyo-section-sub">
              Central repository for Memos, Minutes of Meeting (MOM), Solicitation, Donation, and Partnership Letters
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <input
              type="text"
              placeholder="Search title, code, committee..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ ...inputStyle, width: '230px' }}
            />
            <button type="submit" className="puyo-btn-secondary">
              <Search size={14} /> Search
            </button>
          </form>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {FILTER_TABS.map((tab) => {
            const active = activeType === tab;
            return (
              <button
                key={tab}
                type="button"
                className={active ? 'puyo-btn-primary' : 'puyo-btn-secondary'}
                style={{ padding: '6px 12px', fontSize: '0.78rem' }}
                onClick={() => setActiveType(tab)}
              >
                {tab}
                {tab === 'All' && ` (${countsByType.All})`}
              </button>
            );
          })}
        </div>
      </section>

      {/* UPLOAD FORM + LIBRARY LIST */}
      <section className="puyo-grid-2" style={{ gap: '14px', alignItems: 'start' }}>
        <form className="puyo-card" style={cardStyle} onSubmit={handleUpload}>
          <h3 className="puyo-section-title" style={{ marginBottom: '10px' }}>
            Upload Secretariat File
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '8px' }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.76rem', fontWeight: 700 }}>
                Document Type
                <select
                  value={form.doc_type}
                  onChange={(e) => setForm({ ...form, doc_type: e.target.value })}
                  style={inputStyle}
                >
                  {DOC_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.76rem', fontWeight: 700 }}>
                Control / Ref Code
                <input
                  type="text"
                  placeholder="e.g., PUYO-MEMO-2026-04"
                  value={form.doc_code}
                  onChange={(e) => setForm({ ...form, doc_code: e.target.value })}
                  style={inputStyle}
                />
              </label>
            </div>

            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.76rem', fontWeight: 700 }}>
              Document Title
              <input
                type="text"
                required
                placeholder="e.g., General Assembly MOM or Partner Solicitation Letter"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                style={inputStyle}
              />
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.76rem', fontWeight: 700 }}>
                Issued / Prepared By
                <input
                  type="text"
                  required
                  placeholder="Secretariat / Officer name"
                  value={form.issued_by}
                  onChange={(e) => setForm({ ...form, issued_by: e.target.value })}
                  style={inputStyle}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.76rem', fontWeight: 700 }}>
                Document Date
                <input
                  type="date"
                  required
                  value={form.document_date}
                  onChange={(e) => setForm({ ...form, document_date: e.target.value })}
                  style={inputStyle}
                />
              </label>
            </div>

            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.76rem', fontWeight: 700 }}>
              Project / Committee
              <input
                type="text"
                placeholder="e.g., Project Turo, Finance, External Affairs"
                value={form.project_or_committee}
                onChange={(e) => setForm({ ...form, project_or_committee: e.target.value })}
                style={inputStyle}
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.76rem', fontWeight: 700 }}>
              Notes / Brief Description
              <input
                type="text"
                placeholder="Key details or recipient organization"
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                style={inputStyle}
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.76rem', fontWeight: 700 }}>
              Attach File (PDF, DOC/DOCX, XLS/XLSX, PNG/JPG)
              <input
                ref={fileInputRef}
                type="file"
                required
                accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.png,.jpg,.jpeg,image/png,image/jpeg"
                onChange={handleFileChange}
                style={inputStyle}
              />
            </label>

            <button type="submit" className="puyo-btn-primary" disabled={uploading}>
              <Upload size={15} /> {uploading ? 'Uploading...' : 'Upload to Library'}
            </button>
          </div>
        </form>

        <div className="puyo-card" style={cardStyle}>
          <h3 className="puyo-section-title" style={{ marginBottom: '10px' }}>
            Available Documents ({documents.length})
          </h3>

          {loading ? (
            <p className="puyo-section-sub">Loading secretariat files...</p>
          ) : documents.length === 0 ? (
            <p className="puyo-section-sub">No secretariat documents match the current filter.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {documents.map((doc) => {
                const fileUrl = documentService.getFileUrl(doc.stored_filename);
                return (
                  <div
                    key={doc.id}
                    style={{
                      padding: '12px',
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      background: '#f8fafc',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', alignItems: 'center' }}>
                      <span className="puyo-pill pill-approved">{doc.doc_type}</span>
                      <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>
                        {String(doc.document_date || '').slice(0, 10)} • {doc.doc_code}
                      </span>
                    </div>

                    <div style={{ fontWeight: 700, fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <FileText size={15} /> {doc.title}
                    </div>

                    <div style={{ fontSize: '0.78rem', color: '#475569' }}>
                      By <strong>{doc.issued_by}</strong> • {doc.project_or_committee} • {doc.file_name} ({formatFileSize(doc.file_size)})
                    </div>

                    {doc.summary && (
                      <div style={{ fontSize: '0.8rem', color: '#334155' }}>{doc.summary}</div>
                    )}

                    <div style={{ display: 'flex', gap: '8px', marginTop: '4px', flexWrap: 'wrap' }}>
                      <a
                        href={fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="puyo-btn-secondary"
                        style={{ padding: '5px 10px', fontSize: '0.76rem', textDecoration: 'none' }}
                      >
                        <ExternalLink size={13} /> Open / Preview
                      </a>
                      <a
                        href={fileUrl}
                        download={doc.file_name}
                        className="puyo-btn-secondary"
                        style={{ padding: '5px 10px', fontSize: '0.76rem', textDecoration: 'none' }}
                      >
                        <Download size={13} /> Download
                      </a>
                      <button
                        type="button"
                        className="puyo-btn-secondary"
                        style={{ padding: '5px 10px', fontSize: '0.76rem' }}
                        onClick={() => handleDelete(doc)}
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}