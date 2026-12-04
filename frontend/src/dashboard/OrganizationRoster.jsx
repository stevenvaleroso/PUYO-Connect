import { useEffect, useMemo, useRef, useState } from 'react';
import { Image as ImageIcon, Pencil, Save, Trash2, UserPlus, Users, X } from 'lucide-react';
import { organizationService } from '../services/organizationService';

const GROUPS = [
  { value: 'PUYO_EXECUTIVE', label: 'PUYO Executive' },
  { value: 'PUYO_LEAD', label: 'PUYO Lead' },
  { value: 'PROGRAM_COMMITTEE', label: 'Program Committee' },
  { value: 'JR_ADVISER', label: 'Jr Adviser' },
  { value: 'SK', label: 'Sangguniang Kabataan (SK)' },
];

const EXECUTIVE_ORDER = [
  'EXECUTIVE DIRECTOR',
  'ASSOCIATE DIRECTOR',
  'SECRETARIAT',
  'OPERATIONS OFFICER',
  'FINANCE OFFICER',
  'SOCIAL MEDIA MANAGER',
  'GRAPHIC DESIGNER',
  'INTERNAL RELATIONS OFFICER',
  'EXTERNAL RELATIONS OFFICER',
];

const POSITION_RANK = new Map([
  ['EXECUTIVE DIRECTOR', 1],
  ['PUYO PRESIDENT', 1.5],
  ['ASSOCIATE DIRECTOR', 2],
  ['SECRETARIAT', 3],
  ['OPERATIONS OFFICER', 4],
  ['FINANCE OFFICER', 5],
  ['SOCIAL MEDIA MANAGER', 6],
  ['GRAPHIC DESIGNER', 7],
  ['INTERNAL RELATIONS OFFICER', 8],
  ['EXTERNAL RELATIONS OFFICER', 9],
  ['JR ADVISER', 1],
  ['JR. ADVISER', 1],
  ['JR ADVISOR', 1],
  ['JUNIOR ADVISER', 1],
  ['SK CHAIRPERSON', 1],
  ['SK CHAIRMAN', 1],
  ['SK PRESIDENT', 1],
  ['SK KAGAWAD', 2],
  ['SK COUNCILOR', 2],
  ['SK SECRETARY', 3],
  ['SK TREASURER', 4],
]);

const DEFAULT_MEMBER = {
  officer_name: '',
  position_title: '',
  roster_group: 'PUYO_EXECUTIVE',
  committee_name: '',
  photo_scale: 1,
  photo_pos_x: 50,
  photo_pos_y: 50,
  frame_size: 128,
};

const inputStyle = {
  padding: '7px 10px',
  borderRadius: 9,
  border: '1px solid #cbd5e1',
  width: '100%',
  minWidth: 0,
  boxSizing: 'border-box',
  fontSize: '0.82rem',
  background: '#ffffff',
  color: '#0f172a',
};

const cardStyle = {
  padding: 16,
  borderRadius: 16,
  border: '1px solid #e2e8f0',
  background: '#ffffff',
  boxShadow: '0 8px 22px rgba(15, 23, 42, 0.045)',
  boxSizing: 'border-box',
  minWidth: 0,
};

function compareText(a, b) {
  return String(a || '').localeCompare(String(b || ''), 'en', { sensitivity: 'base' });
}

function compareNames(a, b) {
  return compareText(a.officer_name, b.officer_name);
}

function isProgramLead(member) {
  return /\b(lead(?:er)?s?|heads?|chairs?(?:persons?)?)\b/i.test(String(member.position_title || ''));
}

function extractCommitteeFromTitle(title) {
  const cleaned = String(title || '').trim();
  const match = cleaned.match(
    /^([A-Za-z0-9&/ -]+?)\s+(?:PROGRAM\s+)?(?:HEAD|LEAD|LEADER|CHAIR|CHAIRPERSON|OFFICER|MEMBER|COORDINATOR)s?$/i
  );
  if (!match) return '';
  const prefix = match[1].trim();
  if (!prefix || /^PROGRAM$/i.test(prefix)) return '';
  return prefix.toUpperCase();
}

function getCommitteeTitle(member) {
  const explicit = String(member.committee_name || '').trim();
  if (explicit) return explicit;
  const fromTitle = extractCommitteeFromTitle(member.position_title);
  if (fromTitle) return fromTitle;
  return 'General Committee';
}

function usePhotoSelection() {
  const [selection, setSelection] = useState(null);

  useEffect(() => {
    return () => {
      if (selection?.url) URL.revokeObjectURL(selection.url);
    };
  }, [selection]);

  const selectPhoto = (event) => {
    const file = event.target.files?.[0];
    if (selection?.url) URL.revokeObjectURL(selection.url);
    setSelection(file ? { file, url: URL.createObjectURL(file) } : null);
    event.target.value = '';
  };

  const clearPhoto = () => {
    if (selection?.url) URL.revokeObjectURL(selection.url);
    setSelection(null);
  };

  return [selection, selectPhoto, clearPhoto];
}

function positionRank(title) {
  const normalized = String(title || '').trim().toUpperCase();
  const exactIndex = EXECUTIVE_ORDER.indexOf(normalized);
  if (exactIndex !== -1) return exactIndex + 1;
  if (POSITION_RANK.has(normalized)) return POSITION_RANK.get(normalized);
  for (const [position, rank] of POSITION_RANK) {
    if (normalized.startsWith(position)) return rank;
  }
  return 999;
}

function comparePositions(a, b) {
  const rankDifference = positionRank(a.position_title) - positionRank(b.position_title);
  if (rankDifference) return rankDifference;
  return compareText(a.position_title, b.position_title) || compareNames(a, b);
}

function getRosterGroup(member) {
  const explicitGroup = String(member.roster_group || '').trim().toUpperCase();
  if (explicitGroup === 'PUYO_LEAD') return 'PUYO_LEAD';
  if (explicitGroup === 'SK') return 'SK';
  if (explicitGroup === 'JR_ADVISER') return 'JR_ADVISER';
  if (explicitGroup === 'PROGRAM_COMMITTEE') return 'PROGRAM_COMMITTEE';

  const title = String(member.position_title || '').trim().toUpperCase();
  if (title.includes('ADVISER') || title.includes('ADVISOR')) return 'JR_ADVISER';
  if (EXECUTIVE_ORDER.includes(title)) return 'PUYO_EXECUTIVE';
  if (
    /\b(PROGRAM\s+)?(HEAD|LEAD|LEADER|CHAIR|CHAIRPERSON|OFFICER|MEMBER|COORDINATOR)\b/i.test(title)
  ) {
    return 'PROGRAM_COMMITTEE';
  }
  return 'PUYO_EXECUTIVE';
}

function getInitials(name) {
  return (
    String(name || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase() || 'NO PHOTO'
  );
}

function getGroupColor(group) {
  if (group === 'PUYO_LEAD') return ['#1d4ed8', '#dbeafe'];
  if (group === 'PROGRAM_COMMITTEE') return ['#7c3aed', '#ede9fe'];
  if (group === 'JR_ADVISER') return ['#0369a1', '#e0f2fe'];
  if (group === 'SK') return ['#b45309', '#fef3c7'];
  return ['#047857', '#d1fae5'];
}

function getGroupLabel(group) {
  const found = GROUPS.find((item) => item.value === group);
  return found ? found.label : 'PUYO Executive';
}

function getPhotoFrameSize(member) {
  const size = Number(member.frame_size ?? 128);
  return Number.isFinite(size) ? Math.min(160, Math.max(40, size)) : 128;
}

function getPhotoImageStyle(member) {
  const rawPositionX = Number(member.photo_pos_x ?? 50);
  const rawPositionY = Number(member.photo_pos_y ?? 50);
  const positionX = Number.isFinite(rawPositionX) ? Math.min(100, Math.max(0, rawPositionX)) : 50;
  const positionY = Number.isFinite(rawPositionY) ? Math.min(100, Math.max(0, rawPositionY)) : 50;
  const requestedScale = Number(member.photo_scale ?? 1);
  const offset = Math.max(Math.abs(positionX - 50), Math.abs(positionY - 50));
  const safeScale = offset === 0 ? 0.5 : 1 + offset / 200;
  const scale = Math.max(Number.isFinite(requestedScale) ? requestedScale : 1, safeScale);

  return {
    position: 'absolute',
    width: `${scale * 100}%`,
    height: `${scale * 100}%`,
    left: `${(1 - scale) * positionX}%`,
    top: `${(1 - scale) * positionY}%`,
    maxWidth: 'none',
    objectFit: 'cover',
    objectPosition: 'center',
  };
}

export default function OrganizationRoster() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [newMember, setNewMember] = useState(() => ({ ...DEFAULT_MEMBER }));
  const [editingId, setEditingId] = useState(null);
  const [editMember, setEditMember] = useState(() => ({ ...DEFAULT_MEMBER }));
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [zoomedMember, setZoomedMember] = useState(null);
  const [addPhotoSettingsOpen, setAddPhotoSettingsOpen] = useState(false);
  const [editPhotoSettingsOpen, setEditPhotoSettingsOpen] = useState(false);
  const [newPhoto, selectNewPhoto, clearNewPhoto] = usePhotoSelection();
  const [editPhoto, selectEditPhoto, clearEditPhoto] = usePhotoSelection();

  const addFileInputRef = useRef(null);
  const editFileInputRef = useRef(null);

  const loadMembers = async () => {
    try {
      const data = await organizationService.getOfficers();
      setMembers(Array.isArray(data?.officers) ? data.officers : []);
    } catch (error) {
      setFeedback({ type: 'error', text: error.message || 'Could not load the organization roster.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    organizationService
      .getOfficers()
      .then((data) => {
        if (active) setMembers(Array.isArray(data?.officers) ? data.officers : []);
      })
      .catch((error) => {
        if (active) {
          setFeedback({ type: 'error', text: error.message || 'Could not load the organization roster.' });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const groupedMembers = useMemo(() => {
    const executives = [];
    const puyoLeads = [];
    const advisers = [];
    const sk = [];
    const committees = new Map();

    for (const member of members) {
      const group = getRosterGroup(member);
      if (group === 'PUYO_LEAD') {
        puyoLeads.push(member);
      } else if (group === 'SK') {
        sk.push(member);
      } else if (group === 'JR_ADVISER') {
        advisers.push(member);
      } else if (group === 'PROGRAM_COMMITTEE') {
        const name = getCommitteeTitle(member);
        const key = name.toLocaleLowerCase('en');
        if (!committees.has(key)) committees.set(key, { name, members: [] });
        committees.get(key).members.push({ ...member, _committeeTitle: name });
      } else {
        executives.push(member);
      }
    }

    executives.sort(comparePositions);
    puyoLeads.sort(compareNames);
    advisers.sort(compareNames);
    sk.sort(comparePositions);

    const committeeList = Array.from(committees.values())
      .map((committee) => {
        const leads = committee.members.filter(isProgramLead).sort(compareNames);
        const officers = committee.members
          .filter((member) => !isProgramLead(member))
          .sort(compareNames);
        return {
          ...committee,
          leads,
          officers,
        };
      })
      .sort((a, b) => compareText(a.name, b.name));

    const programLeads = committeeList
      .flatMap((committee) => committee.leads)
      .sort(
        (a, b) => compareText(a._committeeTitle, b._committeeTitle) || compareNames(a, b)
      );

    return {
      executives,
      puyoLeads,
      programLeads,
      advisers,
      sk,
      committees: committeeList,
    };
  }, [members]);

  const committeeNames = useMemo(
    () => groupedMembers.committees.map((committee) => committee.name),
    [groupedMembers.committees]
  );

  const makePayload = (member) => ({
    officer_name: member.officer_name.trim(),
    position_title: member.position_title.trim(),
    roster_group: member.roster_group,
    committee_name:
      member.roster_group === 'PROGRAM_COMMITTEE' ? member.committee_name.trim() : '',
    photo_scale: Number(member.photo_scale ?? 1),
    photo_pos_x: Number(member.photo_pos_x ?? 50),
    photo_pos_y: Number(member.photo_pos_y ?? 50),
    frame_size: Number(member.frame_size ?? 128),
  });

  const handleAdd = async (event) => {
    event.preventDefault();
    setFeedback(null);

    const payload = makePayload(newMember);
    if (!payload.officer_name || !payload.position_title) {
      setFeedback({ type: 'error', text: 'Full name and position are required.' });
      return;
    }
    if (payload.roster_group === 'PROGRAM_COMMITTEE' && !payload.committee_name) {
      setFeedback({ type: 'error', text: 'Committee title is required for program committee members.' });
      return;
    }

    setSaving(true);
    try {
      const result = await organizationService.addOfficer(payload);
      const createdId = result?.id ?? result?.officer?.id;

      if (newPhoto && createdId) {
        try {
          await organizationService.uploadOfficerPhoto(createdId, newPhoto.file);
        } catch (error) {
          setNewMember({ ...DEFAULT_MEMBER });
          clearNewPhoto();
          setFeedback({
            type: 'error',
            text: `Roster entry added, but photo upload failed: ${error.message}`,
          });
          await loadMembers();
          return;
        }
      }

      setNewMember({ ...DEFAULT_MEMBER });
      clearNewPhoto();
      setAddPhotoSettingsOpen(false);
      setFeedback({ type: 'success', text: 'Roster entry added.' });
      await loadMembers();
    } catch (error) {
      setFeedback({ type: 'error', text: error.message || 'Could not add roster entry.' });
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (member, event) => {
    event?.stopPropagation();
    setConfirmDeleteId(null);
    setEditingId(member.id);
    setEditPhotoSettingsOpen(false);
    setEditMember({
      officer_name: member.officer_name || '',
      position_title: member.position_title || '',
      roster_group: getRosterGroup(member),
      committee_name: member.committee_name || extractCommitteeFromTitle(member.position_title) || '',
      photo_filename: member.photo_filename || '',
      photo_scale: Number(member.photo_scale ?? 1),
      photo_pos_x: Number(member.photo_pos_x ?? 50),
      photo_pos_y: Number(member.photo_pos_y ?? 50),
      frame_size: Number(member.frame_size ?? 128),
    });
    clearEditPhoto();
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditMember({ ...DEFAULT_MEMBER });
    setEditPhotoSettingsOpen(false);
    clearEditPhoto();
  };

  const handleSaveEdit = async (event, id) => {
    event.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      await organizationService.updateOfficer(id, makePayload(editMember));
      if (editPhoto) await organizationService.uploadOfficerPhoto(id, editPhoto.file);
      setEditingId(null);
      setEditMember({ ...DEFAULT_MEMBER });
      clearEditPhoto();
      setEditPhotoSettingsOpen(false);
      setFeedback({ type: 'success', text: 'Roster entry updated.' });
      await loadMembers();
    } catch (error) {
      setFeedback({ type: 'error', text: error.message || 'Could not update roster entry.' });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async (member) => {
    setFeedback(null);
    try {
      await organizationService.deleteOfficer(member.id);
      setConfirmDeleteId(null);
      if (zoomedMember?.id === member.id) setZoomedMember(null);
      setFeedback({ type: 'success', text: 'Roster entry removed.' });
      await loadMembers();
    } catch (error) {
      setFeedback({ type: 'error', text: error.message || 'Could not remove roster entry.' });
    }
  };

  const renderFields = (member, setMember, compact = false) => (
    <>
      <label
        style={{
          display: 'grid',
          gap: 3,
          fontSize: compact ? '0.7rem' : '0.75rem',
          fontWeight: 700,
          minWidth: 0,
        }}
      >
        Roster group
        <select
          value={member.roster_group}
          onChange={(event) => {
            const nextGroup = event.target.value;
            setMember({
              ...member,
              roster_group: nextGroup,
              committee_name: nextGroup === 'PROGRAM_COMMITTEE' ? member.committee_name : '',
            });
          }}
          style={{ ...inputStyle, padding: compact ? '6px 8px' : '8px 10px', fontSize: compact ? '0.78rem' : '0.84rem' }}
        >
          {GROUPS.map((group) => (
            <option key={group.value} value={group.value}>
              {group.label}
            </option>
          ))}
        </select>
      </label>

      {member.roster_group === 'PROGRAM_COMMITTEE' && (
        <label
          style={{
            display: 'grid',
            gap: 3,
            fontSize: compact ? '0.7rem' : '0.75rem',
            fontWeight: 700,
            minWidth: 0,
          }}
        >
          Committee
          <input
            type="text"
            list="organization-committee-names"
            required
            maxLength={120}
            value={member.committee_name}
            onChange={(event) => setMember({ ...member, committee_name: event.target.value })}
            placeholder="Committee title"
            style={{ ...inputStyle, padding: compact ? '6px 8px' : '8px 10px', fontSize: compact ? '0.78rem' : '0.84rem' }}
          />
        </label>
      )}

      <label
        style={{
          display: 'grid',
          gap: 3,
          fontSize: compact ? '0.7rem' : '0.75rem',
          fontWeight: 700,
          minWidth: 0,
        }}
      >
        Full name
        <input
          type="text"
          required
          maxLength={150}
          value={member.officer_name}
          onChange={(event) => setMember({ ...member, officer_name: event.target.value })}
          placeholder="Full name"
          style={{ ...inputStyle, padding: compact ? '6px 8px' : '8px 10px', fontSize: compact ? '0.78rem' : '0.84rem' }}
        />
      </label>

      <label
        style={{
          display: 'grid',
          gap: 3,
          fontSize: compact ? '0.7rem' : '0.75rem',
          fontWeight: 700,
          minWidth: 0,
        }}
      >
        Position
        <input
          type="text"
          required
          maxLength={150}
          value={member.position_title}
          onChange={(event) => setMember({ ...member, position_title: event.target.value })}
          placeholder="Position title"
          style={{ ...inputStyle, padding: compact ? '6px 8px' : '8px 10px', fontSize: compact ? '0.78rem' : '0.84rem' }}
        />
      </label>
    </>
  );

  const renderPhotoFields = (
    member,
    setMember,
    setPhotoFile,
    photoPreview,
    fileInputRef,
    settingsOpen,
    onToggleSettings,
    compact = false
  ) => {
    const photoUrl =
      photoPreview ||
      (member.photo_filename ? organizationService.getOfficerPhotoUrl(member.photo_filename) : '');
    const frameSize = getPhotoFrameSize(member);

    return (
      <div
        style={{
          display: 'grid',
          gridColumn: '1 / -1',
          gridTemplateColumns: compact ? 'minmax(0, 1fr)' : 'minmax(180px, 210px) minmax(0, 1fr)',
          gap: 12,
          alignItems: 'center',
          padding: compact ? 9 : 12,
          border: '1px solid #e2e8f0',
          borderRadius: 12,
          background: '#f8fafc',
          boxSizing: 'border-box',
          minWidth: 0,
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            minHeight: 205,
            minWidth: 0,
          }}
        >
          <span
            style={{
              fontSize: '0.68rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: '#1649b8',
              whiteSpace: 'nowrap',
            }}
          >
            Live Photo Preview
          </span>

          <div
            style={{
              position: 'relative',
              width: frameSize,
              maxWidth: '100%',
              aspectRatio: '4 / 5',
              overflow: 'hidden',
              borderRadius: 10,
              display: 'grid',
              placeItems: 'center',
              background: '#e2e8f0',
              color: '#475569',
              fontWeight: 800,
              fontSize: '0.82rem',
              textAlign: 'center',
              boxSizing: 'border-box',
              transition: 'width 120ms ease',
            }}
          >
            {photoUrl ? (
              <img
                src={photoUrl}
                alt={`Image preview for ${member.officer_name || 'Officer'}`}
                style={getPhotoImageStyle(member)}
              />
            ) : (
              <span>Choose a photo</span>
            )}
          </div>

        </div>

        <div
          style={{
            display: 'grid',
            gap: 10,
            alignContent: 'center',
            minWidth: 0,
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={setPhotoFile}
            style={{ display: 'none' }}
          />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button
              type="button"
              className="puyo-btn-secondary"
              style={{ padding: '6px 10px', fontSize: '0.74rem' }}
              onClick={() => fileInputRef.current?.click()}
            >
              <ImageIcon size={13} /> {photoUrl ? 'Change photo' : 'Choose photo'}
            </button>
            <button
              type="button"
              className="puyo-btn-secondary"
              style={{ padding: '6px 10px', fontSize: '0.74rem' }}
              aria-expanded={settingsOpen}
              onClick={onToggleSettings}
            >
              {settingsOpen ? 'Hide adjustments' : 'Adjust photo'}
            </button>
          </div>

          {settingsOpen && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: compact ? 8 : 12,
                padding: 10,
                border: '1px solid #e2e8f0',
                borderRadius: 10,
                background: '#ffffff',
              }}
            >
              {[
                ['Zoom', 'photo_scale', 0.5, 3, 0.05],
                ['Horizontal', 'photo_pos_x', 0, 100, 1],
                ['Vertical', 'photo_pos_y', 0, 100, 1],
                ['Frame width', 'frame_size', 40, 160, 1],
              ].map(([label, field, min, max, step]) => (
                <label
                  key={field}
                  style={{
                    display: 'grid',
                    gap: 4,
                    fontSize: compact ? '0.66rem' : '0.72rem',
                    fontWeight: 700,
                    color: '#334155',
                    minWidth: 0,
                  }}
                >
                  <span style={{ display: 'flex', justifyContent: 'space-between', gap: 4 }}>
                    <span>{label}</span>
                    <span>{member[field]}{field === 'photo_scale' ? '×' : field === 'frame_size' ? 'px' : '%'}</span>
                  </span>
                  <input
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={member[field]}
                    onChange={(event) => setMember({ ...member, [field]: Number(event.target.value) })}
                    style={{ width: '100%', margin: 0, cursor: 'pointer', accentColor: '#1649b8' }}
                  />
                </label>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderPortrait = (member) => {
    const [accent, tint] = getGroupColor(getRosterGroup(member));
    const frameSize = getPhotoFrameSize(member);
    const photoUrl = member.photo_filename
      ? organizationService.getOfficerPhotoUrl(member.photo_filename)
      : '';

    return (
      <div
        aria-hidden="true"
        style={{
          position: 'relative',
          width: frameSize,
          maxWidth: '100%',
          aspectRatio: '4 / 5',
          margin: '0 auto',
          flexShrink: 0,
          display: 'grid',
          placeItems: 'center',
          overflow: 'hidden',
          borderRadius: 11,
          background: tint,
          color: accent,
          fontSize: '1.1rem',
          fontWeight: 900,
        }}
      >
        {photoUrl ? (
          <img
            src={photoUrl}
            alt=""
            style={getPhotoImageStyle(member)}
          />
        ) : (
          getInitials(member.officer_name)
        )}
      </div>
    );
  };

  const renderEditCard = (member, sameCompactSize = false) => {
    const group = getRosterGroup(member);
    const [accent] = getGroupColor(group);

    return (
      <form
        key={member.id}
        onSubmit={(event) => handleSaveEdit(event, member.id)}
        style={{
          padding: sameCompactSize ? '11px' : '13px',
          borderRadius: 14,
          border: '1px solid #cbd5e1',
          borderTop: `3px solid ${accent}`,
          background: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          boxSizing: 'border-box',
          minWidth: 0,
        }}
      >
        {renderFields(editMember, setEditMember, true)}
        {renderPhotoFields(
          editMember,
          setEditMember,
          selectEditPhoto,
          editPhoto?.url,
          editFileInputRef,
          editPhotoSettingsOpen,
          () => setEditPhotoSettingsOpen((open) => !open),
          true
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, marginTop: 2 }}>
          <button
            type="submit"
            className="puyo-btn-primary"
            disabled={saving}
            style={{ padding: '5px 10px', fontSize: '0.73rem', flex: 1, justifyContent: 'center' }}
          >
            <Save size={12} /> Save
          </button>
          <button
            type="button"
            className="puyo-btn-secondary"
            onClick={cancelEdit}
            style={{ padding: '5px 10px', fontSize: '0.73rem', flex: 1, justifyContent: 'center' }}
          >
            <X size={12} /> Cancel
          </button>
        </div>
      </form>
    );
  };

  const renderActionButtons = (member) => {
    const isConfirming = confirmDeleteId === member.id;

    return (
      <div
        onClick={(event) => event.stopPropagation()}
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          gap: 6,
          width: '100%',
          marginTop: 'auto',
          paddingTop: 4,
        }}
      >
        <button
          type="button"
          className="puyo-btn-secondary"
          style={{ padding: '5px 9px', fontSize: '0.72rem' }}
          onClick={(event) => startEdit(member, event)}
        >
          <Pencil size={12} /> Edit
        </button>

        {!isConfirming ? (
          <button
            type="button"
            className="puyo-btn-secondary"
            style={{ padding: '5px 9px', fontSize: '0.72rem' }}
            onClick={() => setConfirmDeleteId(member.id)}
          >
            <Trash2 size={12} /> Remove
          </button>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            <button
              type="button"
              className="puyo-btn-primary"
              style={{
                padding: '4px 8px',
                fontSize: '0.7rem',
                background: '#dc2626',
              }}
              onClick={() => handleConfirmDelete(member)}
            >
              Confirm
            </button>
            <button
              type="button"
              className="puyo-btn-secondary"
              style={{ padding: '4px 8px', fontSize: '0.7rem' }}
              onClick={() => setConfirmDeleteId(null)}
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    );
  };

  const renderPortraitCard = (member, sameCompactSize = false) => {
    if (editingId === member.id) return renderEditCard(member, sameCompactSize);

    const group = getRosterGroup(member);
    const [accent, tint] = getGroupColor(group);
    const committeeTitle = member._committeeTitle || member.committee_name;

    return (
      <article
        key={member.id}
        style={{
          padding: sameCompactSize ? '11px' : '13px',
          borderRadius: 14,
          border: '1px solid #e2e8f0',
          borderTop: `3px solid ${accent}`,
          background: '#f8fafc',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'stretch',
          gap: 6,
          boxSizing: 'border-box',
          minWidth: 0,
        }}
      >
        <button
          type="button"
          aria-label={`View photo of ${member.officer_name}`}
          onClick={() => setZoomedMember(member)}
          style={{
            alignSelf: 'center',
            display: 'block',
            padding: 0,
            border: 0,
            background: 'transparent',
            cursor: 'zoom-in',
            maxWidth: '100%',
          }}
        >
          {renderPortrait(member)}
        </button>

        {/* 2. Name */}
        <div
          style={{
            color: '#0f172a',
            fontSize: sameCompactSize ? '0.88rem' : '0.94rem',
            fontWeight: 800,
            overflowWrap: 'anywhere',
            textAlign: 'left',
          }}
        >
          {member.officer_name}
        </div>

        {/* 3. Position */}
        <div style={{ textAlign: 'left' }}>
          <span
            style={{
              display: 'inline-block',
              padding: '2px 8px',
              borderRadius: 999,
              background: tint,
              color: accent,
              fontSize: '0.68rem',
              fontWeight: 800,
            }}
          >
            {member.position_title}
          </span>
          {group === 'PROGRAM_COMMITTEE' && committeeTitle && (
            <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 600, marginTop: 3 }}>
              {committeeTitle}
            </div>
          )}
        </div>

        {/* 4. Edit and Remove */}
        {renderActionButtons(member)}
      </article>
    );
  };

  const renderSection = (title, subtitle, items, sameCompactSize = false) => (
    <section className="puyo-card" style={cardStyle}>
      <div style={{ marginBottom: 12 }}>
        <h2 className="puyo-section-title" style={{ margin: 0 }}>
          {title} <span style={{ color: '#94a3b8', fontWeight: 600 }}>({items.length})</span>
        </h2>
        {subtitle && (
          <p className="puyo-section-sub" style={{ margin: '3px 0 0' }}>
            {subtitle}
          </p>
        )}
      </div>
      {items.length ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
            gap: 12,
          }}
        >
          {items.map((item) => renderPortraitCard(item, sameCompactSize))}
        </div>
      ) : (
        <p className="puyo-section-sub" style={{ margin: 0 }}>
          No entries yet.
        </p>
      )}
    </section>
  );

  const zoomedPhotoUrl = zoomedMember?.photo_filename
    ? organizationService.getOfficerPhotoUrl(zoomedMember.photo_filename)
    : '';
  // Keep saved scale without shrinking/zooming out below 1
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, width: '100%', boxSizing: 'border-box' }}>
      {feedback && (
        <div
          className="puyo-card"
          role="status"
          style={{
            padding: '12px 16px',
            color: feedback.type === 'error' ? '#991b1b' : '#065f46',
            borderLeft: `4px solid ${feedback.type === 'error' ? '#dc2626' : '#059669'}`,
            fontWeight: 700,
          }}
        >
          {feedback.text}
        </div>
      )}

      <section
        style={{
          ...cardStyle,
          color: '#ffffff',
          border: 'none',
          background: 'linear-gradient(120deg, #0a1b3f 0%, #1649b8 58%, #047857 100%)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: '0.72rem',
            fontWeight: 800,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: '#ffcf5c',
          }}
        >
          <Users size={15} /> Potrero United Youth Organization
        </div>
        <h1 style={{ margin: '8px 0 4px', fontSize: 'clamp(1.2rem, 3vw, 1.5rem)' }}>
          Organization Roster
        </h1>
        <p style={{ margin: 0, color: 'rgba(232, 241, 255, 0.9)', fontSize: '0.84rem' }}>
          Order: Executives, PUYO Leads, Program Leads, Program Officers, Jr Adviser, and SK. Click a photo to view.
        </p>
      </section>

      <section className="puyo-card" style={cardStyle}>
        <h2
          className="puyo-section-title"
          style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}
        >
          <UserPlus size={18} /> Add Roster Entry
        </h2>
        <datalist id="organization-committee-names">
          {committeeNames.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>

        <form
          onSubmit={handleAdd}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))',
            gap: 10,
            alignItems: 'end',
          }}
        >
          {renderPhotoFields(
            newMember,
            setNewMember,
            selectNewPhoto,
            newPhoto?.url,
            addFileInputRef,
            addPhotoSettingsOpen,
            () => setAddPhotoSettingsOpen((open) => !open)
          )}
          {renderFields(newMember, setNewMember, false)}
          <div style={{ gridColumn: '1 / -1' }}>
            <button type="submit" className="puyo-btn-primary" disabled={saving}>
              <UserPlus size={15} /> {saving ? 'Saving...' : 'Add person'}
            </button>
          </div>
        </form>
      </section>

      {loading ? (
        <section className="puyo-card" style={cardStyle}>
          <p className="puyo-section-sub" style={{ margin: 0 }}>
            Loading roster...
          </p>
        </section>
      ) : (
        <>
          {/* 1. Executives */}
          {renderSection(
            'Executives',
            'Executive leadership including Finance Officer.',
            groupedMembers.executives
          )}

          {renderSection('PUYO Leads', 'PUYO leadership.', groupedMembers.puyoLeads)}

          {/* Program Leads (alphabetical by program committee title) */}
          {renderSection(
            'Program Leads',
            'Sorted alphabetically by program committee title.',
            groupedMembers.programLeads
          )}

          {/* 3. Program Officers (each committee is horizontal with officers side-by-side) */}
          <section className="puyo-card" style={{ ...cardStyle, display: 'grid', gap: 14 }}>
            <div>
              <h2 className="puyo-section-title" style={{ margin: 0 }}>
                Program Officers
              </h2>
              <p className="puyo-section-sub" style={{ margin: '3px 0 0' }}>
                Program committees are alphabetical, and officers inside each committee are side-by-side and alphabetical by name.
              </p>
            </div>

            {groupedMembers.committees.filter((committee) => committee.officers.length > 0).length ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {groupedMembers.committees
                  .filter((committee) => committee.officers.length > 0)
                  .map((committee) => (
                    <div
                      key={committee.name}
                      style={{
                        padding: 12,
                        borderRadius: 14,
                        border: '1px solid #e2e8f0',
                        background: '#ffffff',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                        width: '100%',
                        boxSizing: 'border-box',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          paddingBottom: 8,
                          borderBottom: '1px solid #eef2f6',
                        }}
                      >
                        <h3 style={{ margin: 0, fontSize: '0.94rem', fontWeight: 800, color: '#0f172a' }}>
                          {committee.name}
                        </h3>
                        <span className="puyo-pill pill-completed">
                          {committee.officers.length} {committee.officers.length === 1 ? 'Officer' : 'Officers'}
                        </span>
                      </div>

                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
                          gap: 12,
                          width: '100%',
                        }}
                      >
                        {committee.officers.map((officer) => renderPortraitCard(officer, true))}
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <p className="puyo-section-sub" style={{ margin: 0 }}>
                No entries yet.
              </p>
            )}
          </section>

          {/* 4. Jr Adviser (same size as officers) */}
          {renderSection(
            'Jr Adviser',
            'Same size as officers.',
            groupedMembers.advisers,
            true
          )}

          {/* 5. SK */}
          {renderSection(
            'SK',
            'Sangguniang Kabataan.',
            groupedMembers.sk
          )}
        </>
      )}

      {zoomedMember && (
        <div
          onClick={() => setZoomedMember(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.72)',
            display: 'grid',
            placeItems: 'center',
            padding: 16,
            zIndex: 100,
          }}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            style={{
              ...cardStyle,
              width: '100%',
              maxWidth: 380,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: 10,
            }}
          >
            <div style={{ width: '100%', display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="puyo-btn-secondary"
                onClick={() => setZoomedMember(null)}
              >
                <X size={15} /> Close
              </button>
            </div>

            <div
              style={{
                width: 'min(220px, 72vw)',
                aspectRatio: '4 / 5',
                borderRadius: 16,
                overflow: 'hidden',
                background: '#e2e8f0',
                display: 'grid',
                placeItems: 'center',
                color: '#0f172a',
                fontSize: '1.5rem',
                fontWeight: 900,
              }}
            >
              {zoomedPhotoUrl ? (
                <img
                  src={zoomedPhotoUrl}
                  alt={zoomedMember.officer_name}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'contain',
                    objectPosition: 'center',
                  }}
                />
              ) : (
                getInitials(zoomedMember.officer_name)
              )}
            </div>

            <div style={{ fontSize: '1.15rem', fontWeight: 850, color: '#0f172a' }}>
              {zoomedMember.officer_name}
            </div>
            <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#1649b8' }}>
              {zoomedMember.position_title}
            </div>
            <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
              {getGroupLabel(getRosterGroup(zoomedMember))}
              {zoomedMember.committee_name ? ` • ${zoomedMember.committee_name}` : ''}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}