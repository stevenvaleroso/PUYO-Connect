import React, { useState } from 'react';
import { ArrowRight, Lock, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getHomePathForRole } from '../utils/roleAccess';
import puyoCoverPhoto from '../assets/puyocover.jpg';
import puyoLogo from '../assets/puyologo.jpg';

export default function LoginPage({ onLoginSuccess }) {
  const { login, authNotice } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedInUser = await login(username.trim(), password);
      const targetSection = getHomePathForRole(loggedInUser?.role);
      if (typeof onLoginSuccess === 'function') {
        onLoginSuccess(loggedInUser, targetSection);
      }
    } catch (err) {
      setError(err?.message || 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: 'relative',
        minHeight: '100vh',
        width: '100%',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '28px 20px',
        boxSizing: 'border-box',
        fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      <style>{`
        @keyframes puyoBgDrift {
          0% { transform: scale(1.05) translate3d(0, 0, 0); }
          50% { transform: scale(1.12) translate3d(-2%, -1.2%, 0); }
          100% { transform: scale(1.05) translate3d(0, 0, 0); }
        }
        @keyframes puyoOrbOne {
          0% { transform: translate(0px, 0px) scale(1); }
          50% { transform: translate(45px, -30px) scale(1.15); }
          100% { transform: translate(0px, 0px) scale(1); }
        }
        @keyframes puyoOrbTwo {
          0% { transform: translate(0px, 0px) scale(1); }
          50% { transform: translate(-40px, 35px) scale(1.12); }
          100% { transform: translate(0px, 0px) scale(1); }
        }
        @keyframes puyoBadgePulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(245, 184, 46, 0.55); }
          50% { box-shadow: 0 0 0 12px rgba(245, 184, 46, 0); }
        }
        .puyo-pasabog-bg {
          animation: puyoBgDrift 22s ease-in-out infinite;
        }
        .puyo-orb-gold {
          animation: puyoOrbOne 9s ease-in-out infinite;
        }
        .puyo-orb-blue {
          animation: puyoOrbTwo 11s ease-in-out infinite;
        }
        .puyo-logo-ring {
          animation: puyoBadgePulse 2.6s infinite;
        }
        .puyo-connect-input:focus {
          border-color: #f5b82e !important;
          box-shadow: 0 0 0 3px rgba(245, 184, 46, 0.25) !important;
        }
      `}</style>

      {/* Full-Screen PUYO Cover Background */}
      <img
        src={puyoCoverPhoto}
        alt="PUYO Connect Cover"
        className="puyo-pasabog-bg"
        style={{
          position: 'fixed',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: 'center',
          zIndex: 0,
          pointerEvents: 'none',
        }}
      />

      {/* Dramatic Color Overlay */}
      <div
        style={{
          position: 'fixed',
          inset: 0,
          background:
            'linear-gradient(125deg, rgba(8, 18, 48, 0.86) 0%, rgba(22, 73, 184, 0.68) 55%, rgba(8, 18, 48, 0.88) 100%)',
          zIndex: 1,
          pointerEvents: 'none',
        }}
      />

      {/* Moving Glowing Orbs */}
      <div
        className="puyo-orb-gold"
        style={{
          position: 'fixed',
          top: '12%',
          left: '14%',
          width: '240px',
          height: '240px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(245, 184, 46, 0.34) 0%, transparent 70%)',
          filter: 'blur(8px)',
          zIndex: 1,
          pointerEvents: 'none',
        }}
      />
      <div
        className="puyo-orb-blue"
        style={{
          position: 'fixed',
          bottom: '12%',
          right: '14%',
          width: '280px',
          height: '280px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(99, 102, 241, 0.38) 0%, transparent 70%)',
          filter: 'blur(10px)',
          zIndex: 1,
          pointerEvents: 'none',
        }}
      />

      {/* Main Layout */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          width: '100%',
          maxWidth: '960px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '34px',
          alignItems: 'center',
        }}
      >
        {/* Left: Highlighted PUYO Connect + Short Simple Explanation */}
        <div style={{ color: '#ffffff' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '18px' }}>
            <img
              src={puyoLogo}
              alt="PUYO Connect Logo"
              className="puyo-logo-ring"
              style={{
                width: '62px',
                height: '62px',
                borderRadius: '50%',
                objectFit: 'cover',
                border: '2.5px solid #f5b82e',
                background: '#ffffff',
                flexShrink: 0,
              }}
            />
            <span
              style={{
                fontSize: '0.74rem',
                fontWeight: 800,
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                color: '#fde68a',
                background: 'rgba(255, 255, 255, 0.12)',
                border: '1px solid rgba(255, 255, 255, 0.24)',
                padding: '6px 12px',
                borderRadius: '999px',
              }}
            >
              Barangay Potrero, Malabon
            </span>
          </div>

          <h1
            style={{
              margin: '0 0 12px',
              fontSize: 'clamp(2.5rem, 5.2vw, 3.8rem)',
              fontWeight: 800,
              lineHeight: 1.02,
              letterSpacing: '-0.03em',
              background: 'linear-gradient(90deg, #ffffff 0%, #fde68a 52%, #f5b82e 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              textShadow: '0 12px 30px rgba(0, 0, 0, 0.35)',
            }}
          >
            PUYO Connect
          </h1>

          <p
            style={{
              margin: 0,
              fontSize: '1rem',
              lineHeight: 1.6,
              color: 'rgba(248, 250, 252, 0.94)',
              maxWidth: '430px',
              fontWeight: 500,
            }}
          >
            PUYO unites youth groups in Barangay Potrero for leadership, volunteerism, and community service.
          </p>
        </div>

        {/* Right: Sign-In Card */}
        <div
          style={{
            background: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(16px)',
            borderRadius: '22px',
            padding: '30px 28px',
            border: '2px solid rgba(245, 184, 46, 0.55)',
            boxShadow: '0 24px 60px rgba(5, 12, 32, 0.55)',
            color: '#0f172a',
          }}
        >
          <h2 style={{ margin: '0 0 4px', fontSize: '1.35rem', fontWeight: 800, color: '#0c1f4a' }}>
            Sign In
          </h2>
          <p style={{ margin: '0 0 20px', fontSize: '0.84rem', color: '#475569' }}>
            Enter your account details to continue.
          </p>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.8rem', fontWeight: 700 }}>
              Username
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <User
                  size={15}
                  color="#64748b"
                  style={{ position: 'absolute', left: '12px', pointerEvents: 'none' }}
                />
                <input
                  type="text"
                  required
                  autoComplete="username"
                  placeholder="Enter username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="puyo-connect-input"
                  style={{
                    width: '100%',
                    padding: '11px 12px 11px 36px',
                    borderRadius: '11px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.88rem',
                    boxSizing: 'border-box',
                    color: '#0f172a',
                    background: '#ffffff',
                    outline: 'none',
                  }}
                />
              </div>
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.8rem', fontWeight: 700 }}>
              Password
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Lock
                  size={15}
                  color="#64748b"
                  style={{ position: 'absolute', left: '12px', pointerEvents: 'none' }}
                />
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="puyo-connect-input"
                  style={{
                    width: '100%',
                    padding: '11px 12px 11px 36px',
                    borderRadius: '11px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.88rem',
                    boxSizing: 'border-box',
                    color: '#0f172a',
                    background: '#ffffff',
                    outline: 'none',
                  }}
                />
              </div>
            </label>

            {(error || authNotice) && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: '10px',
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  color: '#991b1b',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                }}
              >
                {error || authNotice}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              style={{
                marginTop: '6px',
                padding: '12px 16px',
                borderRadius: '11px',
                border: 'none',
                background: 'linear-gradient(135deg, #1649b8 0%, #0c1f4a 100%)',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: '0.9rem',
                cursor: submitting ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: '0 12px 24px -8px rgba(12, 31, 74, 0.55)',
                opacity: submitting ? 0.75 : 1,
              }}
            >
              {submitting ? 'Signing in...' : 'Sign In'}
              {!submitting && <ArrowRight size={16} />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}