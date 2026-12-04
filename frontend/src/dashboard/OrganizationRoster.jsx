import { useEffect, useMemo, useState } from 'react';
import { Pencil, Save, Trash2, UserPlus, Users, X } from 'lucide-react';
import { organizationService } from '../services/organizationService';

const GROUPS = [
  { value: 'PUYO_EXECUTIVE', label: 'PUYO Executive' },
  { value: 'PROGRAM_COMMITTEE', label: 'Program Committee' },
  { value: 'JR_ADVISER', label: 'Jr Adviser' },
  { value: 'SK', label: 'Sangguniang Kabataan (SK)' },
];

const POSITION_RANK = new Map([
  ['EXECUTIVE DIRECTOR', 1],
  ['PUYO PRESIDENT', 2],
  ['ASSOCIATE DIRECTOR', 3],
  ['SECRETARIAT', 4],
  ['FINANCE OFFICER', 5],
  ['OPERATIONS OFFICER', 6],
  ['INTERNAL RELATIONS OFFICER', 7],
  ['SOCIAL MEDIA MANAGER', 8],
  ['GRAPHIC DESIGNER', 9],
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
};

const inputStyle = {
  padding: '9px 11px',
  borderRadius: 10,
  border: '1px solid #cbd5e1',
  width: '100%',
  boxSizing: 'border-box',
  fontSize: '0.84rem',
  background: '#ffffff',
};

const cardStyle = {
  padding: 18,
  borderRadius: 16,
  border: '1px solid #e2e8f0',
  background: '#ffffff',
  boxShadow: '0 8px 22px rgba(15, 23, 42, 0.045)',
};

function compareNames(a, b) {
  return String(a.officer_name || '').localeCompare(
    String(b.officer_name || ''),
    'en',
    { sensitivity: 'base' }
  );
}

function positionRank(title) {
  const normalized = String(title || '').trim().toUpperCase();
  if (POSITION_RANK.has(normalized)) return POSITION_RANK.get(normalized);
  for (const [position, rank] of POSITION_RANK) {
    if (normalized.startsWith(position)) return rank;
  }
  return 999;
}

function comparePositions(a, b) {
  const rankDifference = positionRank(a.position_title) - positionRank(b.position_title);
  if (rankDifference) return rankDifference;
  const positionDifference = String(a.position_title || '').localeCompare(
    String(b.position_title || ''),
    'en',
    { sensitivity: 'base' }
  );
  return positionDifference || compareNames(a, b);
}

function getRosterGroup(member) {
  const group = String(member.roster_group || 'PUYO').trim().toUpperCase();
  if (group !== 'PUYO') return group;

  const title = String(member.position_title || '').trim().toUpperCase();
  if (title.includes('ADVISER') || title.includes('ADVISOR')) return 'JR_ADVISER';
  return 'PUYO_EXECUTIVE';
}

function getInitials(name) {
  return String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || '—';
}

function getGroupColor(group) {
  if (group === 'PROGRAM_COMMITTEE') return ['#7c3aed', '#ede9fe'];
  if (group === 'JR_ADVISER') return ['#0369a1', '#e0f2fe'];
  if (group === 'SK') return ['#b45309', '#fef3c7'];
  return ['#047857', '#d1fae5'];
}

export default function OrganizationRoster() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [newMember, setNewMember] = useState({ ...DEFAULT_MEMBER });
  const [editingId, setEditingId] = useState(null);
  const [editMember, setEditMember] = useState({ ...DEFAULT_MEMBER });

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
    organizationService.getOfficers()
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
    const advisers = [];
    const sk = [];
    const committees = new Map();

    for (const member of members) {
      const group = getRosterGroup(member);
      if (group === 'SK') {
        sk.push(member);
      } else if (group === 'JR_ADVISER') {
        advisers.push(member);
      } else if (group === 'PROGRAM_COMMITTEE') {
        const name = String(member.committee_name || '').trim() || 'Program Committee';
        const key = name.toLocaleLowerCase('en');
        if (!committees.has(key)) committees.set(key, { name, members: [] });
        committees.get(key).members.push(member);
      } else {
        executives.push(member);
      }
    }

    executives.sort(comparePositions);
    advisers.sort(comparePositions);
    sk.sort(comparePositions);
    const committeeList = Array.from(committees.values())
      .map((committee) => ({ ...committee, members: committee.members.sort(compareNames) }))
      .sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));

    return { executives, advisers, sk, committees: committeeList };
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
  });

  const handleAdd = async (event) => {
    event.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      await organizationService.addOfficer(makePayload(newMember));
      setNewMember({ ...DEFAULT_MEMBER });
      setFeedback({ type: 'success', text: 'Roster entry added.' });
      await loadMembers();
    } catch (error) {
      setFeedback({ type: 'error', text: error.message || 'Could not add roster entry.' });
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (member) => {
    setEditingId(member.id);
    setEditMember({
      officer_name: member.officer_name || '',
      position_title: member.position_title || '',
      roster_group: getRosterGroup(member),
      committee_name: member.committee_name || '',
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditMember({ ...DEFAULT_MEMBER });
  };

  const handleSaveEdit = async (event, id) => {
    event.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      await organizationService.updateOfficer(id, makePayload(editMember));
      setEditingId(null);
      setEditMember({ ...DEFAULT_MEMBER });
      setFeedback({ type: 'success', text: 'Roster entry updated.' });
      await loadMembers();
    } catch (error) {
      setFeedback({ type: 'error', text: error.message || 'Could not update roster entry.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (member) => {
    if (!window.confirm(`Remove ${member.officer_name} from the roster?`)) return;
    setFeedback(null);
    try {
      await organizationService.deleteOfficer(member.id);
      setFeedback({ type: 'success', text: 'Roster entry removed.' });
      await loadMembers();
    } catch (error) {
      setFeedback({ type: 'error', text: error.message || 'Could not remove roster entry.' });
    }
  };

  const renderFields = (member, setMember) => (
    <>
      <label style={{ display: 'grid', gap: 5, fontSize: '0.78rem', fontWeight: 700 }}>
        Roster group
        <select
          value={member.roster_group}
          onChange={(event) => setMember({ ...member, roster_group: event.target.value })}
          style={inputStyle}
        >
          {GROUPS.map((group) => (
            <option key={group.value} value={group.value}>{group.label}</option>
          ))}
        </select>
      </label>
      {member.roster_group === 'PROGRAM_COMMITTEE' && (
        <label style={{ display: 'grid', gap: 5, fontSize: '0.78rem', fontWeight: 700 }}>
          Committee title
          <input
            type="text"
            list="organization-committee-names"
            required
            maxLength={120}
            value={member.committee_name}
            onChange={(event) => setMember({ ...member, committee_name: event.target.value })}
            placeholder="Type a committee title or add one"
            style={inputStyle}
          />
        </label>
      )}
      <label style={{ display: 'grid', gap: 5, fontSize: '0.78rem', fontWeight: 700 }}>
        Full name
        <input
          type="text"
          required
          maxLength={150}
          value={member.officer_name}
          onChange={(event) => setMember({ ...member, officer_name: event.target.value })}
          placeholder="Enter one person"
          style={inputStyle}
        />
      </label>
      <label style={{ display: 'grid', gap: 5, fontSize: '0.78rem', fontWeight: 700 }}>
        Position
        <input
          type="text"
          required
          maxLength={150}
          value={member.position_title}
          onChange={(event) => setMember({ ...member, position_title: event.target.value })}
          placeholder="e.g. Executive Director, Program Head, Officer"
          style={inputStyle}
        />
      </label>
    </>
  );

  const renderMember = (member) => {
    if (editingId === member.id) {
      return (
        <form
          key={member.id}
          onSubmit={(event) => handleSaveEdit(event, member.id)}
          style={{ ...cardStyle, display: 'grid', gap: 10 }}
        >
          {renderFields(editMember, setEditMember)}
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" className="puyo-btn-primary" disabled={saving}>
              <Save size={14} /> Save
            </button>
            <button type="button" className="puyo-btn-secondary" onClick={cancelEdit}>
              <X size={14} /> Cancel
            </button>
          </div>
        </form>
      );
    }

    const group = getRosterGroup(member);
    const [accent, tint] = getGroupColor(group);

    return (
      <article
        key={member.id}
        style={{
          ...cardStyle,
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          minWidth: 0,
          background: 'linear-gradient(145deg, #ffffff 35%, #f8fafc 100%)',
        }}
      >
        <div
          aria-hidden="true"
          style={{
            width: 58,
            height: 58,
            flexShrink: 0,
            display: 'grid',
            placeItems: 'center',
            borderRadius: 18,
            background: tint,
            color: accent,
            fontSize: '1.05rem',
            fontWeight: 900,
            letterSpacing: '0.04em',
          }}
        >
          {getInitials(member.officer_name)}
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div
            style={{
              color: '#0f172a',
              fontSize: '0.98rem',
              fontWeight: 850,
              overflowWrap: 'anywhere',
            }}
          >
            {member.officer_name}
          </div>
          <span
            style={{
              display: 'inline-block',
              marginTop: 5,
              padding: '3px 8px',
              borderRadius: 999,
              background: tint,
              color: accent,
              fontSize: '0.7rem',
              fontWeight: 800,
            }}
          >
            {member.position_title}
          </span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
            <button type="button" className="puyo-btn-secondary" onClick={() => startEdit(member)}>
              <Pencil size={13} /> Edit
            </button>
            <button type="button" className="puyo-btn-secondary" onClick={() => handleDelete(member)}>
              <Trash2 size={13} /> Remove
            </button>
          </div>
        </div>
      </article>
    );
  };

  const renderCompactMember = (member) => {
    if (editingId === member.id) return renderMember(member);

    const [accent, tint] = getGroupColor(getRosterGroup(member));

    return (
      <article
        key={member.id}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          padding: '12px 14px',
          border: '1px solid #e2e8f0',
          borderLeft: `3px solid ${accent}`,
          borderRadius: 12,
          background: '#f8fafc',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
          <div
            aria-hidden="true"
            style={{
              width: 38,
              height: 38,
              flexShrink: 0,
              display: 'grid',
              placeItems: 'center',
              borderRadius: 12,
              background: tint,
              color: accent,
              fontSize: '0.8rem',
              fontWeight: 900,
            }}
          >
            {getInitials(member.officer_name)}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ color: '#0f172a', fontSize: '0.9rem', fontWeight: 800, overflowWrap: 'anywhere' }}>
              {member.officer_name}
            </div>
            <div style={{ color: '#64748b', fontSize: '0.76rem', marginTop: 2 }}>
              {member.position_title}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', flexShrink: 0, gap: 6 }}>
          <button type="button" className="puyo-btn-secondary" onClick={() => startEdit(member)}>
            <Pencil size={13} /> Edit
          </button>
          <button type="button" className="puyo-btn-secondary" onClick={() => handleDelete(member)}>
            <Trash2 size={13} /> Remove
          </button>
        </div>
      </article>
    );
  };

  const renderSection = (title, items, compact = false) => (
    <section className="puyo-card" style={cardStyle}>
      <h2 className="puyo-section-title" style={{ marginBottom: 12 }}>
        {title} <span style={{ color: '#94a3b8', fontWeight: 600 }}>({items.length})</span>
      </h2>
      {items.length ? (
        <div style={{ display: 'grid', gridTemplateColumns: compact ? '1fr' : 'repeat(auto-fill, minmax(270px, 1fr))', gap: 10 }}>
          {items.map(compact ? renderCompactMember : renderMember)}
        </div>
      ) : (
        <p className="puyo-section-sub" style={{ margin: 0 }}>No entries yet.</p>
      )}
    </section>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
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
          background: 'linear-gradient(120deg, #0f172a 0%, #164e63 55%, #047857 100%)',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, opacity: 0.82, fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
            <Users size={15} /> Potrero United Youth Organization
          </div>
          <h1 style={{ margin: '10px 0 4px', fontSize: '1.5rem', letterSpacing: '-0.02em' }}>
            Organization Roster
          </h1>
          <p style={{ margin: 0, color: '#d1fae5', fontSize: '0.86rem' }}>
            Add one person at a time. Positions determine officer order; committee titles and committee members are alphabetized.
          </p>
        </div>
      </section>

      <section className="puyo-card" style={cardStyle}>
        <h2 className="puyo-section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <UserPlus size={18} /> Add one roster entry
        </h2>
        <datalist id="organization-committee-names">
          {committeeNames.map((name) => <option key={name} value={name} />)}
        </datalist>
        <form
          onSubmit={handleAdd}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 12,
            alignItems: 'end',
          }}
        >
          {renderFields(newMember, setNewMember)}
          <button type="submit" className="puyo-btn-primary" disabled={saving}>
            <UserPlus size={15} /> {saving ? 'Saving...' : 'Add person'}
          </button>
        </form>
      </section>

      {loading ? (
        <section className="puyo-card" style={cardStyle}>
          <p className="puyo-section-sub" style={{ margin: 0 }}>Loading roster...</p>
        </section>
      ) : (
        <>
          {renderSection('PUYO Executives', groupedMembers.executives)}
          {groupedMembers.committees.map((committee) => (
            <section key={committee.name} className="puyo-card" style={cardStyle}>
              <h2 className="puyo-section-title" style={{ marginBottom: 12 }}>
                {committee.name} <span style={{ color: '#94a3b8', fontWeight: 600 }}>— Lead &amp; Officers ({committee.members.length})</span>
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 10 }}>
                {committee.members.map(renderCompactMember)}
              </div>
            </section>
          ))}
          {renderSection('Jr Adviser', groupedMembers.advisers, true)}
          {renderSection('Sangguniang Kabataan (SK)', groupedMembers.sk)}
        </>
      )}
    </div>
  );
}
