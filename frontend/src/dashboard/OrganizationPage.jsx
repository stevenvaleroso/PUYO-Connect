import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  UserPlus,
  Pencil,
  Trash2,
  Check,
  X,
  ImagePlus,
  Sparkles,
  Users,
  Shield,
  RotateCcw,
  ZoomIn,
} from 'lucide-react';
import { organizationService } from '../services/organizationService';

const ORG_PROJECTS = [
  'Inter-organization Sports fest',
  'Palarong Pinoy',
  'Medical and Dental mission',
  'Alternative Learning System or known as ALS',
  'Training, Seminars and Workshop',
  'Cultural development',
  'Clean and Green projects',
  'And others.',
];

const EXECUTIVE_POSITIONS = new Set([
  'EXECUTIVE DIRECTOR',
  'ASSOCIATE DIRECTOR',
  'SECRETARIAT',
  'FINANCE OFFICER',
  'OPERATIONS OFFICER',
  'SOCIAL MEDIA MANAGER',
  'GRAPHIC DESIGNER',
  'INTERNAL RELATIONS OFFICER',
]);

const EXECUTIVE_RANK = new Map([
  ['EXECUTIVE DIRECTOR', 1],
  ['ASSOCIATE DIRECTOR', 2],
  ['SECRETARIAT', 3],
  ['FINANCE OFFICER', 4],
  ['OPERATIONS OFFICER', 5],
  ['INTERNAL RELATIONS OFFICER', 6],
  ['SOCIAL MEDIA MANAGER', 7],
  ['GRAPHIC DESIGNER', 8],
]);

const SK_RANK = new Map([
  ['SK CHAIRMAN', 1],
  ['SK CHAIRPERSON', 1],
  ['SK PRESIDENT', 1],
  ['SK KAGAWAD', 2],
  ['SK KAGAWADS', 2],
  ['SK COUNCILOR', 2],
  ['SK SECRETARY', 3],
  ['SK TREASURER', 4],
]);

const cardStyle = {
  padding: '18px',
  background: '#ffffff',
  borderRadius: '14px',
  border: '1px solid #e2e8f0',
};

const inputStyle = {
  padding: '8px 10px',
  borderRadius: '10px',
  border: '1px solid #cbd5e1',
  width: '100%',
  minWidth: 0,
  boxSizing: 'border-box',
  fontSize: '0.82rem',
  background: '#ffffff',
  color: '#0f172a',
};

const DEFAULT_FRAME = {
  photo_scale: 1,
  photo_pos_x: 50,
  photo_pos_y: 50,
  frame_size: 128,
};

const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function validatePhoto(file) {
  if (!file) return null;
  const okType =
    ALLOWED_PHOTO_TYPES.includes(file.type) || /\.(jpe?g|png|webp)$/i.test(file.name || '');
  if (!okType) {
    return 'Only JPG, PNG, or WEBP pictures are allowed.';
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return `Picture is too large (${(file.size / 1048576).toFixed(1)} MB). Maximum is 10 MB.`;
  }
  return null;
}

function getRank(title, rankMap) {
  const normalized = String(title || '').trim().toUpperCase();
  if (rankMap.has(normalized)) return rankMap.get(normalized);
  for (const [key, rank] of rankMap.entries()) {
    if (normalized.startsWith(key)) return rank;
  }
  return 999;
}

function compareByPositionHierarchy(a, b, rankMap) {
  const rankA = getRank(a.position_title, rankMap);
  const rankB = getRank(b.position_title, rankMap);
  if (rankA !== rankB) return rankA - rankB;
  return (Number(a.sort_order) || 99) - (Number(b.sort_order) || 99);
}

function OfficerPortraitFrame({
  src,
  alt,
  scale = 1,
  posX = 50,
  posY = 50,
  frameSize = 128,
  displaySize = null,
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const safeScale = Math.max(0.5, Math.min(2.5, Number(scale) || 1));
  const safeX = Math.max(0, Math.min(100, Number(posX) ?? 50));
  const safeY = Math.max(0, Math.min(100, Number(posY) ?? 50));
  const boxPx = displaySize || Math.max(96, Math.min(200, Number(frameSize) || 128));

  return (
    <div
      style={{
        width: `${boxPx}px`,
        height: `${boxPx}px`,
        borderRadius: '14px',
        overflow: 'hidden',
        border: '2px solid #cbd5e1',
        background: '#e2e8f0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        position: 'relative',
      }}
    >
      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          onError={() => setFailed(true)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transformOrigin: `${safeX}% ${safeY}%`,
            transform: `scale(${safeScale})`,
            transition: 'transform 0.12s ease-out',
            pointerEvents: 'none',
            userSelect: 'none',
          }}
        />
      ) : (
        <ImagePlus size={28} color="#64748b" />
      )}
    </div>
  );
}

export default function OrganizationPage() {
  const addFileInputRef = useRef(null);
  const [officers, setOfficers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [zoomedOfficer, setZoomedOfficer] = useState(null);

  const [newOfficer, setNewOfficer] = useState({
    officer_name: '',
    position_title: '',
    roster_group: 'PUYO',
    ...DEFAULT_FRAME,
    photo: null,
  });

  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({
    officer_name: '',
    position_title: '',
    roster_group: 'PUYO',
    ...DEFAULT_FRAME,
    photo: null,
  });

  const [editPreviewUrl, setEditPreviewUrl] = useState(null);

  useEffect(() => {
    if (!editDraft.photo) {
      setEditPreviewUrl(null);
      return undefined;
    }
    const url = URL.createObjectURL(editDraft.photo);
    setEditPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [editDraft.photo]);

  const loadOfficers = async () => {
    setLoading(true);
    try {
      const data = await organizationService.getOfficers();
      setOfficers(Array.isArray(data?.officers) ? data.officers : []);
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to load officers.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOfficers();
  }, []);

  const { executives, programOfficers, skOfficers } = useMemo(() => {
    const execs = [];
    const programs = [];
    const sk = [];

    for (const off of officers) {
      const group = String(off.roster_group || 'PUYO').trim().toUpperCase();
      if (group === 'SK') {
        sk.push(off);
        continue;
      }
      const pos = String(off.position_title || '').trim().toUpperCase();
      if (EXECUTIVE_POSITIONS.has(pos)) {
        execs.push(off);
      } else {
        programs.push(off);
      }
    }

    execs.sort((a, b) => compareByPositionHierarchy(a, b, EXECUTIVE_RANK));
    sk.sort((a, b) => compareByPositionHierarchy(a, b, SK_RANK));

    return { executives: execs, programOfficers: programs, skOfficers: sk };
  }, [officers]);

  const handleAddOfficer = async (e) => {
    e.preventDefault();
    setFeedback(null);

    const fd = new FormData();
    fd.append('officer_name', newOfficer.officer_name.trim());
    fd.append('position_title', newOfficer.position_title.trim());
    fd.append('roster_group', newOfficer.roster_group);
    fd.append('photo_scale', String(newOfficer.photo_scale));
    fd.append('photo_pos_x', String(newOfficer.photo_pos_x));
    fd.append('photo_pos_y', String(newOfficer.photo_pos_y));
    fd.append('frame_size', String(newOfficer.frame_size));
    if (newOfficer.photo instanceof File) {
      fd.append('photo', newOfficer.photo, newOfficer.photo.name);
    }

    setSaving(true);
    try {
      await organizationService.addOfficer(fd);
      setNewOfficer({
        officer_name: '',
        position_title: '',
        roster_group: newOfficer.roster_group,
        ...DEFAULT_FRAME,
        photo: null,
      });
      if (addFileInputRef.current) {
        addFileInputRef.current.value = '';
      }
      setFeedback({ type: 'success', text: 'Officer and picture saved to SQL roster.' });
      await loadOfficers();
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Could not add officer.' });
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (e, officer) => {
    e.stopPropagation();
    setEditingId(officer.id);
    setEditDraft({
      officer_name: officer.officer_name || '',
      position_title: officer.position_title || '',
      roster_group: String(officer.roster_group || 'PUYO').toUpperCase(),
      photo_scale: Number(officer.photo_scale) || 1,
      photo_pos_x: officer.photo_pos_x ?? 50,
      photo_pos_y: officer.photo_pos_y ?? 50,
      frame_size: officer.frame_size ?? 128,
      photo: null,
    });
  };

  const cancelEdit = (e) => {
    e?.stopPropagation();
    setEditingId(null);
    setEditDraft({
      officer_name: '',
      position_title: '',
      roster_group: 'PUYO',
      ...DEFAULT_FRAME,
      photo: null,
    });
  };

  const saveEdit = async (e, id) => {
    e.stopPropagation();
    setFeedback(null);

    const fd = new FormData();
    fd.append('officer_name', editDraft.officer_name.trim());
    fd.append('position_title', editDraft.position_title.trim());
    fd.append('roster_group', editDraft.roster_group);
    fd.append('photo_scale', String(editDraft.photo_scale));
    fd.append('photo_pos_x', String(editDraft.photo_pos_x));
    fd.append('photo_pos_y', String(editDraft.photo_pos_y));
    fd.append('frame_size', String(editDraft.frame_size));
    if (editDraft.photo instanceof File) {
      fd.append('photo', editDraft.photo, editDraft.photo.name);
    }

    setSaving(true);
    try {
      await organizationService.updateOfficer(id, fd);
      setEditingId(null);
      setEditDraft({
        officer_name: '',
        position_title: '',
        roster_group: 'PUYO',
        ...DEFAULT_FRAME,
        photo: null,
      });
      setFeedback({ type: 'success', text: 'Saved officer details and photo framing to SQL.' });
      await loadOfficers();
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Could not update officer.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (e, officer) => {
    e.stopPropagation();
    setFeedback(null);
    try {
      await organizationService.deleteOfficer(officer.id);
      if (zoomedOfficer?.id === officer.id) setZoomedOfficer(null);
      setFeedback({ type: 'success', text: `Removed ${officer.officer_name}.` });
      await loadOfficers();
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Could not remove officer.' });
    }
  };

  const renderFramingControls = (state, setState) => (
    <div
      onClick={(e) => e.stopPropagation()}
      style={{
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
        padding: '8px',
        borderRadius: '10px',
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        fontSize: '0.71rem',
        fontWeight: 700,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>Zoom: {Number(state.photo_scale || 1).toFixed(2)}x</span>
        <button
          type="button"
          className="puyo-btn-secondary"
          style={{ padding: '2px 6px', fontSize: '0.67rem' }}
          onClick={() => setState({ ...state, ...DEFAULT_FRAME })}
        >
          <RotateCcw size={10} /> Reset Center
        </button>
      </div>
      <input
        type="range"
        min="0.6"
        max="2.2"
        step="0.05"
        value={state.photo_scale ?? 1}
        onChange={(e) => setState({ ...state, photo_scale: Number(e.target.value) })}
      />

      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <span>Horizontal (X): {state.photo_pos_x ?? 50}%</span>
        <span>Vertical (Y): {state.photo_pos_y ?? 50}%</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
        <input
          type="range"
          min="0"
          max="100"
          value={state.photo_pos_x ?? 50}
          onChange={(e) => setState({ ...state, photo_pos_x: Number(e.target.value) })}
        />
        <input
          type="range"
          min="0"
          max="100"
          value={state.photo_pos_y ?? 50}
          onChange={(e) => setState({ ...state, photo_pos_y: Number(e.target.value) })}
        />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <span>Frame Size: {state.frame_size ?? 128}px</span>
      </div>
      <input
        type="range"
        min="96"
        max="190"
        step="2"
        value={state.frame_size ?? 128}
        onChange={(e) => setState({ ...state, frame_size: Number(e.target.value) })}
      />
    </div>
  );

  const renderOfficerCard = (officer) => {
    const isEditing = editingId === officer.id;
    const photoUrl =
      (isEditing && editPreviewUrl) || organizationService.getPhotoUrl(officer.photo_filename);
    const activeScale = isEditing ? editDraft.photo_scale : Number(officer.photo_scale) || 1;
    const activeX = isEditing ? editDraft.photo_pos_x : officer.photo_pos_x ?? 50;
    const activeY = isEditing ? editDraft.photo_pos_y : officer.photo_pos_y ?? 50;
    const activeSize = isEditing ? editDraft.frame_size : officer.frame_size ?? 128;

    return (
      <div
        key={officer.id}
        onClick={() => {
          if (!isEditing) setZoomedOfficer(officer);
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (!isEditing && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            setZoomedOfficer(officer);
          }
        }}
        style={{
          border: '1px solid #cbd5e1',
          borderRadius: '16px',
          padding: '18px',
          background: '#f8fafc',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: '10px',
          cursor: isEditing ? 'default' : 'pointer',
          transition: 'transform 0.14s ease, box-shadow 0.14s ease, border-color 0.14s ease',
        }}
      >
        <OfficerPortraitFrame
          src={photoUrl}
          alt={officer.officer_name}
          scale={activeScale}
          posX={activeX}
          posY={activeY}
          frameSize={activeSize}
        />

        {isEditing ? (
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '6px' }}
          >
            <input
              type="text"
              value={editDraft.officer_name}
              onChange={(e) => setEditDraft({ ...editDraft, officer_name: e.target.value })}
              placeholder="Name"
              style={inputStyle}
            />
            <input
              type="text"
              value={editDraft.position_title}
              onChange={(e) => setEditDraft({ ...editDraft, position_title: e.target.value })}
              placeholder="Position"
              style={inputStyle}
            />
            <select
              value={editDraft.roster_group}
              onChange={(e) => setEditDraft({ ...editDraft, roster_group: e.target.value })}
              style={inputStyle}
            >
              <option value="PUYO">PUYO Roster</option>
              <option value="SK">SK Roster</option>
            </select>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const file = e.target.files?.[0] || null;
                const err = validatePhoto(file);
                if (err) {
                  e.target.value = '';
                  setFeedback({ type: 'error', text: err });
                  return;
                }
                setEditDraft({ ...editDraft, photo: file });
              }}
              style={inputStyle}
            />

            {renderFramingControls(editDraft, setEditDraft)}

            <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', marginTop: '4px' }}>
              <button
                type="button"
                className="puyo-btn-primary"
                style={{ padding: '5px 10px', fontSize: '0.75rem' }}
                disabled={saving}
                onClick={(e) => saveEdit(e, officer.id)}
              >
                <Check size={13} /> Save
              </button>
              <button
                type="button"
                className="puyo-btn-secondary"
                style={{ padding: '5px 10px', fontSize: '0.75rem' }}
                onClick={cancelEdit}
              >
                <X size={13} /> Cancel
              </button>
            </div>
          </div>
        ) : (
          <>
            <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{officer.officer_name}</div>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569' }}>
              {officer.position_title}
            </div>

            <div style={{ display: 'flex', gap: '6px', marginTop: '4px', flexWrap: 'wrap', justifyContent: 'center' }}>
              <button
                type="button"
                className="puyo-btn-secondary"
                style={{ padding: '4px 8px', fontSize: '0.74rem' }}
                onClick={(e) => {
                  e.stopPropagation();
                  setZoomedOfficer(officer);
                }}
              >
                <ZoomIn size={12} /> Zoom
              </button>
              <button
                type="button"
                className="puyo-btn-secondary"
                style={{ padding: '4px 8px', fontSize: '0.74rem' }}
                onClick={(e) => startEdit(e, officer)}
              >
                <Pencil size={12} /> Edit
              </button>
              <button
                type="button"
                className="puyo-btn-secondary"
                style={{ padding: '4px 8px', fontSize: '0.74rem' }}
                onClick={(e) => handleDelete(e, officer)}
              >
                <Trash2 size={12} /> Remove
              </button>
            </div>
          </>
        )}
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', color: '#0f172a' }}>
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

      {/* BACKGROUND OF POTRERO UNITED YOUTH ORGANIZATION */}
      <section className="puyo-card" style={cardStyle}>
        <h2 className="puyo-section-title" style={{ marginBottom: '10px' }}>
          BACKGROUND OF POTRERO UNITED YOUTH ORGANIZATION
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.9rem', lineHeight: 1.65 }}>
          <p style={{ margin: 0 }}>
            The Potrero United Youth Organization was established in December 2010 by the Sangguniang Kabataan headed by SK Chairperson Khate Nolasco together with 7 SK Kagawads and the team KISLAP. It comprises 21 different youth organizations in Potrero and reached up to 30 organizations by the end of 2013.
          </p>
          <p style={{ margin: 0 }}>
            As of December 2026 We have 49 active youth organizations.
          </p>
          <p style={{ margin: 0 }}>
            As the youth of Potrero became more active as the October 2013 SK elections was fast approaching, Senator Bong-Bong Marcos proposed the postponement of the SK Elections to give way to the reformation in its qualification. The bill was now approved by the Senate and signed by the President Benigno Aquino III into law.
          </p>
          <p style={{ margin: 0 }}>
            Months later, several members of PUYO attended a team building/seminar last December 19-20, 2013 and elected a new set of officers with the presence of KISLAP as part of SK officials together with DILG head Ms. Leah Peralta.
          </p>
          <p style={{ margin: 0 }}>
            PUYO headed by its officers now aims to continue projects for the development of the youth and the community in general which are (but not limited to):
          </p>
          <ol style={{ margin: '2px 0 0 20px', padding: 0 }}>
            {ORG_PROJECTS.map((item) => (
              <li key={item} style={{ marginBottom: '3px' }}>
                {item}
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* PUYO VER. UNIQUE DESIGN */}
      <section className="puyo-card" style={cardStyle}>
        <h3
          className="puyo-section-title"
          style={{ marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <Sparkles size={17} /> PUYO Ver. — Unique Design Philosophy
        </h3>
        <p style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.65, color: '#334155' }}>
          <strong>PUYO Ver.</strong> is designed specifically for grassroots youth governance in Barangay Potrero—bringing together PUYO leadership, active youth organizations, and Sangguniang Kabataan (SK) partners under one clear, structured workspace. Instead of scattered chats or static spreadsheets, officers can update rosters during re-elections and re-appointments, fine-tune portrait framing, and inspect individual profiles seamlessly.
        </p>
      </section>

      {/* ADD NEW OFFICER (PUYO OR SK) */}
      <section className="puyo-card" style={cardStyle}>
        <h3
          className="puyo-section-title"
          style={{ marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <UserPlus size={17} /> Add Officer (PUYO or SK)
        </h3>

        <form
          onSubmit={handleAddOfficer}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '10px',
            alignItems: 'end',
          }}
        >
          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.76rem', fontWeight: 700 }}>
            Roster Group
            <select
              value={newOfficer.roster_group}
              onChange={(e) => setNewOfficer({ ...newOfficer, roster_group: e.target.value })}
              style={inputStyle}
            >
              <option value="PUYO">PUYO Officer</option>
              <option value="SK">SK Official</option>
            </select>
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.76rem', fontWeight: 700 }}>
            Name
            <input
              type="text"
              required
              placeholder="Full name"
              value={newOfficer.officer_name}
              onChange={(e) => setNewOfficer({ ...newOfficer, officer_name: e.target.value })}
              style={inputStyle}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.76rem', fontWeight: 700 }}>
            Position
            <input
              type="text"
              required
              placeholder="e.g., EXECUTIVE DIRECTOR or SK KAGAWAD"
              value={newOfficer.position_title}
              onChange={(e) => setNewOfficer({ ...newOfficer, position_title: e.target.value })}
              style={inputStyle}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.76rem', fontWeight: 700 }}>
            Picture (JPG, PNG, WEBP)
            <input
              ref={addFileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const file = e.target.files?.[0] || null;
                const err = validatePhoto(file);
                if (err) {
                  e.target.value = '';
                  setFeedback({ type: 'error', text: err });
                  return;
                }
                setNewOfficer({ ...newOfficer, photo: file });
              }}
              style={inputStyle}
            />
          </label>

          <button type="submit" className="puyo-btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Add to Roster'}
          </button>
        </form>
      </section>

      {/* EXECUTIVE OFFICERS */}
      <section className="puyo-card" style={cardStyle}>
        <h3
          className="puyo-section-title"
          style={{ marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <Shield size={17} /> PUYO Executive Officers ({executives.length})
        </h3>
        {loading ? (
          <p className="puyo-section-sub">Loading executive officers...</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(215px, 1fr))', gap: '16px' }}>
            {executives.map(renderOfficerCard)}
          </div>
        )}
      </section>

      {/* PROGRAM OFFICERS & ADVISERS */}
      <section className="puyo-card" style={cardStyle}>
        <h3
          className="puyo-section-title"
          style={{ marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <Users size={17} /> PUYO Program Officers & Advisers ({programOfficers.length})
        </h3>
        {loading ? (
          <p className="puyo-section-sub">Loading program officers...</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(215px, 1fr))', gap: '16px' }}>
            {programOfficers.map(renderOfficerCard)}
          </div>
        )}
      </section>

      {/* SANGGUNIANG KABATAAN (SK) — CONNECTED TO SQL */}
      <section className="puyo-card" style={cardStyle}>
        <h3 className="puyo-section-title" style={{ marginBottom: '12px' }}>
          Sangguniang Kabataan (SK) ({skOfficers.length})
        </h3>
        {loading ? (
          <p className="puyo-section-sub">Loading SK officials...</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(215px, 1fr))', gap: '16px' }}>
            {skOfficers.map(renderOfficerCard)}
          </div>
        )}
      </section>

      {/* ZOOMED OFFICER MODAL WHEN CLICKING CARD PADDING / CARD */}
      {zoomedOfficer && (
        <div
          onClick={() => setZoomedOfficer(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.72)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            zIndex: 999,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#ffffff',
              borderRadius: '18px',
              padding: '24px',
              maxWidth: '420px',
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: '12px',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.35)',
            }}
          >
            <OfficerPortraitFrame
              src={organizationService.getPhotoUrl(zoomedOfficer.photo_filename)}
              alt={zoomedOfficer.officer_name}
              scale={Number(zoomedOfficer.photo_scale) || 1}
              posX={zoomedOfficer.photo_pos_x ?? 50}
              posY={zoomedOfficer.photo_pos_y ?? 50}
              frameSize={zoomedOfficer.frame_size ?? 128}
              displaySize={240}
            />
            <div style={{ fontWeight: 800, fontSize: '1.15rem' }}>{zoomedOfficer.officer_name}</div>
            <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#475569' }}>
              {zoomedOfficer.position_title}
            </div>
            <button
              type="button"
              className="puyo-btn-secondary"
              onClick={() => setZoomedOfficer(null)}
            >
              <X size={14} /> Close Zoom View
            </button>
          </div>
        </div>
      )}
    </div>
  );
}