import { useState } from 'react';
import { authService } from '../services/authService';

const cardStyle = {
  padding: '18px',
  background: '#ffffff',
  borderRadius: '14px',
  border: '1px solid #e2e8f0',
};

const inputStyle = {
  padding: '9px 11px',
  borderRadius: '10px',
  border: '1px solid #cbd5e1',
  width: '100%',
  boxSizing: 'border-box',
  fontSize: '0.86rem',
};

export default function AccountSettings({ user, updateUser }) {
  const [fullName, setFullName] = useState(user?.fullName || user?.name || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const data = await authService.updateAccount({
        full_name: fullName.trim(),
        current_password: currentPassword,
        new_password: newPassword,
      });
      updateUser(data.user);
      setFullName(data.user.fullName || '');
      setCurrentPassword('');
      setNewPassword('');
      setFeedback({ type: 'success', text: 'Account settings saved.' });
    } catch (error) {
      setFeedback({ type: 'error', text: error.message || 'Could not save account settings.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="puyo-card" style={cardStyle}>
      <h2 className="puyo-section-title">Account preferences</h2>
      <p className="puyo-section-sub">
        Update your display name or password. Enter your current password to confirm changes.
      </p>

      {feedback && (
        <div
          role="status"
          style={{
            marginBottom: 14,
            padding: '10px 12px',
            borderRadius: 9,
            color: feedback.type === 'error' ? '#991b1b' : '#065f46',
            background: feedback.type === 'error' ? '#fef2f2' : '#ecfdf5',
          }}
        >
          {feedback.text}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        style={{ display: 'grid', gap: 12, maxWidth: 520 }}
      >
        <label style={{ display: 'grid', gap: 5, fontSize: '0.82rem', fontWeight: 700 }}>
          Username
          <input value={user?.username || ''} readOnly style={{ ...inputStyle, background: '#f8fafc' }} />
        </label>
        <label style={{ display: 'grid', gap: 5, fontSize: '0.82rem', fontWeight: 700 }}>
          Display name
          <input
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            required
            minLength={2}
            maxLength={100}
            style={inputStyle}
          />
        </label>
        <label style={{ display: 'grid', gap: 5, fontSize: '0.82rem', fontWeight: 700 }}>
          Current password
          <input
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            required
            style={inputStyle}
          />
        </label>
        <label style={{ display: 'grid', gap: 5, fontSize: '0.82rem', fontWeight: 700 }}>
          New password <span style={{ fontWeight: 400, color: '#64748b' }}>(optional, 8+ characters)</span>
          <input
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            minLength={8}
            style={inputStyle}
          />
        </label>
        <div>
          <button type="submit" className="puyo-btn-primary" disabled={saving || !currentPassword}>
            {saving ? 'Saving...' : 'Save account settings'}
          </button>
        </div>
      </form>
    </section>
  );
}
