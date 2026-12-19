import { useState } from 'react';
import { EeuLogo } from './EeuLogo';
import { loginUser, registerUser } from '../utils/api';

export function AuthPage({ onAuthenticated, onNavigateAdmin }) {
  const [mode, setMode] = useState('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Login fields
  const [loginEeuId, setLoginEeuId] = useState('');
  const [loginPin, setLoginPin] = useState('');

  // Registration fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [eeuId, setEeuId] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [role, setRole] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');

  async function handleLoginSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const session = await loginUser({ eeuId: loginEeuId, pin: loginPin });
      onAuthenticated(session);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleRegisterSubmit(e) {
    e.preventDefault();
    setError('');

    const finalRole = role.trim();
    const cleanPhone = phoneNumber.trim();

    if (
      !firstName.trim() ||
      !lastName.trim() ||
      !eeuId.trim() ||
      !cleanPhone ||
      !finalRole
    ) {
      setError(
        'Please enter First Name, Father Name, EEU ID, Phone Number, and Role.'
      );
      return;
    }

    if (cleanPhone.replace(/\D/g, '').length < 7) {
      setError('Please enter a valid phone number.');
      return;
    }

    if (pin.length < 4) {
      setError('PIN / password must be at least 4 characters.');
      return;
    }

    if (pin !== confirmPin) {
      setError('PIN / password confirmation does not match.');
      return;
    }

    setLoading(true);
    try {
      const session = await registerUser({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        eeuId: eeuId.trim(),
        phoneNumber: cleanPhone,
        role: finalRole,
        pin,
      });
      onAuthenticated(session);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-header">
          <EeuLogo size={42} />
          <button
            type="button"
            className="btn ghost sm"
            onClick={onNavigateAdmin}
          >
            Admin Login
          </button>
        </div>

        <h1 className="auth-title">
          {mode === 'login'
            ? 'Sign in to Site Category Assessment'
            : 'Request Assessment System Access'}
        </h1>
        <p className="auth-subtitle">
          {mode === 'login'
            ? 'Enter your EEU ID and PIN / password to access the assessment dashboard.'
            : 'Submit your details for administrator review. Access opens automatically once approved.'}
        </p>

        <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Register &amp; Request Approval
          </button>
        </div>

        {error && (
          <div className="error" role="alert" style={{ marginBottom: '14px', marginTop: 0 }}>
            {error}
          </div>
        )}

        {mode === 'login' ? (
          <form onSubmit={handleLoginSubmit} className="auth-form">
            <div className="field">
              <label htmlFor="login-eeu-id">EEU ID</label>
              <input
                id="login-eeu-id"
                value={loginEeuId}
                onChange={(e) => setLoginEeuId(e.target.value)}
                placeholder="Enter your EEU ID"
                autoComplete="username"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="login-pin">PIN / Password</label>
              <input
                id="login-pin"
                type="password"
                value={loginPin}
                onChange={(e) => setLoginPin(e.target.value)}
                placeholder="Enter your PIN or password"
                autoComplete="current-password"
                required
              />
            </div>

            <button
              type="submit"
              className="btn"
              style={{ width: '100%', padding: '10px 14px' }}
              disabled={loading}
            >
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="auth-form">
            <div className="grid">
              <div className="field">
                <label htmlFor="reg-first-name">First Name</label>
                <input
                  id="reg-first-name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="First name"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="reg-last-name">Father Name</label>
                <input
                  id="reg-last-name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Father name"
                  required
                />
              </div>
            </div>

            <div className="grid">
              <div className="field">
                <label htmlFor="reg-eeu-id">EEU ID</label>
                <input
                  id="reg-eeu-id"
                  value={eeuId}
                  onChange={(e) => setEeuId(e.target.value)}
                  placeholder="e.g. 123456"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="reg-phone">Phone Number</label>
                <input
                  id="reg-phone"
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="e.g. 0911126765"
                  autoComplete="tel"
                  required
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="reg-role">Role</label>
              <input
                id="reg-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Enter your role"
                required
              />
            </div>

            <div className="grid">
              <div className="field">
                <label htmlFor="reg-pin">Create PIN / Password</label>
                <input
                  id="reg-pin"
                  type="password"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="At least 4 characters"
                  autoComplete="new-password"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="reg-confirm-pin">Confirm PIN / Password</label>
                <input
                  id="reg-confirm-pin"
                  type="password"
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value)}
                  placeholder="Re-enter PIN / password"
                  autoComplete="new-password"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn green"
              style={{ width: '100%', padding: '10px 14px' }}
              disabled={loading}
            >
              {loading ? 'Submitting request…' : 'Submit & Wait for Approval'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
