import React from 'react';
import { LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LogoutButton({ onLogout }) {
  const { logout, user } = useAuth();

  if (!user) return null;

  const handleClick = () => {
    logout();
    if (typeof onLogout === 'function') {
      onLogout();
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
        padding: '8px 12px',
        borderRadius: '10px',
        border: '1px solid #cbd5e1',
        background: '#ffffff',
        color: '#0f172a',
        fontWeight: 700,
        fontSize: '0.82rem',
        cursor: 'pointer',
      }}
    >
      <LogOut size={15} />
      <span>Logout</span>
    </button>
  );
}