import { useEffect, useState } from 'react';
import { authService } from '../services/authService';

const ROLES = ['OVERALL', 'OPERATIONS', 'FINANCIAL', 'SECRETARIAT'];
const MODULES = [
  { key: 'home', label: 'Home' },
  { key: 'financial', label: 'Financial' },
  { key: 'inventory', label: 'Inventory' },
  { key: 'requests', label: 'Requests' },
  { key: 'documents', label: 'Documents' },
  { key: 'organizations', label: 'Organizations' },
  { key: 'roles', label: 'Roles & access' },
  { key: 'settings', label: 'Settings' },
];
const ACCESS = {
  OVERALL: new Set(MODULES.map((module) => module.key)),
  OPERATIONS: new Set(['inventory', 'settings']),
  FINANCIAL: new Set(['financial', 'settings']),
  SECRETARIAT: new Set(['documents', 'settings']),
};

const cardStyle = {
  padding: '18px',
  background: '#ffffff',
  borderRadius: '14px',
  border: '1px solid #e2e8f0',
};

export default function RolesAccess({ user }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    let active = true;
    authService.getUsers()
      .then((data) => {
        if (active) setUsers(Array.isArray(data.users) ? data.users : []);
      })
      .catch((error) => {
        if (active) {
          setFeedback({ type: 'error', text: error.message || 'Could not load user accounts.' });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleRoleChange = async (target, role) => {
    setSavingId(target.id);
    setFeedback(null);
    try {
      await authService.updateUserRole(target.id, role);
      setUsers((current) =>
        current.map((account) => (account.id === target.id ? { ...account, role } : account))
      );
      setFeedback({
        type: 'success',
        text: `Updated ${target.full_name || target.username}'s role.`,
      });
    } catch (error) {
      setFeedback({ type: 'error', text: error.message || 'Could not update user role.' });
    } finally {
      setSavingId(null);
    }
  };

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

      <section className="puyo-card" style={cardStyle}>
        <h2 className="puyo-section-title">Role permissions</h2>
        <p className="puyo-section-sub">
          Access is based on the signed-in account role. OVERALL has organization-wide access.
        </p>
        <div className="puyo-table-wrap">
          <table className="puyo-table">
            <thead>
              <tr>
                <th>Role</th>
                {MODULES.map((module) => <th key={module.key}>{module.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {ROLES.map((role) => (
                <tr key={role}>
                  <td><strong>{role}</strong></td>
                  {MODULES.map((module) => (
                    <td key={module.key} style={{ textAlign: 'center' }}>
                      {ACCESS[role].has(module.key) ? 'Yes' : '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="puyo-card" style={cardStyle}>
        <h2 className="puyo-section-title">Manage user roles</h2>
        <p className="puyo-section-sub">
          Role changes apply on the user’s next sign-in. Your own role cannot be changed here.
        </p>
        {loading ? (
          <p className="puyo-section-sub">Loading accounts...</p>
        ) : (
          <div className="puyo-table-wrap">
            <table className="puyo-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Username</th>
                  <th>Position</th>
                  <th>Role</th>
                </tr>
              </thead>
              <tbody>
                {users.map((account) => {
                  const isSelf = Number(user?.sub) === Number(account.id);
                  return (
                    <tr key={account.id}>
                      <td>{account.full_name}</td>
                      <td>{account.username}</td>
                      <td>{account.position_label || '—'}</td>
                      <td>
                        <select
                          aria-label={`Role for ${account.username}`}
                          value={account.role}
                          disabled={isSelf || savingId === account.id}
                          onChange={(event) => handleRoleChange(account, event.target.value)}
                          style={{
                            padding: '7px 9px',
                            borderRadius: 8,
                            border: '1px solid #cbd5e1',
                            background: isSelf ? '#f8fafc' : '#ffffff',
                          }}
                        >
                          {ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
                        </select>
                        {isSelf && <small style={{ display: 'block' }}>Your account</small>}
                      </td>
                    </tr>
                  );
                })}
                {!users.length && (
                  <tr><td colSpan={4}>No user accounts found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
