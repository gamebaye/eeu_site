import { useEffect, useState } from 'react';
import { EeuLogo } from './EeuLogo';
import { fetchSession } from '../utils/api';

export function PendingApprovalPage({
  user,
  onSessionChange,
  onLogout,
  onNavigateAdmin,
}) {
  const [checking, setChecking] = useState(false);
  const [lastChecked, setLastChecked] = useState(() =>
    new Date().toLocaleTimeString()
  );

  const isRejected = user.status === 'rejected';

  async function checkNow() {
    setChecking(true);
    try {
      const session = await fetchSession();
      setLastChecked(new Date().toLocaleTimeString());
      onSessionChange(session);
    } catch {
      // Keep polling silently on transient network glitches
    } finally {
      setChecking(false);
    }
  }

  useEffect(() => {
    if (isRejected) return undefined;
    const timer = setInterval(() => {
      checkNow();
    }, 3000);
    return () => clearInterval(timer);
  }, [isRejected]);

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

        <div className="status-banner">
          <span
            className={`status-pill ${isRejected ? 'rejected' : 'pending'}`}
          >
            {!isRejected && <span className="pulse-dot" aria-hidden="true" />}
            {isRejected ? 'Access Rejected' : 'Waiting for Admin Approval'}
          </span>
        </div>

        <h1 className="auth-title" style={{ marginTop: '12px' }}>
          {isRejected
            ? 'Your access request was not approved'
            : 'Submission received — awaiting approval'}
        </h1>
        <p className="auth-subtitle">
          {isRejected
            ? 'An administrator has declined this request. Contact your administrator for clarification or sign out.'
            : 'An administrator will review your submitted details. This screen checks automatically and will enter the assessment dashboard as soon as you are approved.'}
        </p>

        {isRejected && user.rejectionReason && (
          <div className="error" style={{ marginBottom: '14px' }}>
            <b>Reason:</b> {user.rejectionReason}
          </div>
        )}

        <div className="subpanel" style={{ marginTop: 0 }}>
          <h3>Submitted User Details</h3>
          <div className="scoreline">
            <span className="muted">Full Name</span>
            <b>
              {user.firstName} {user.lastName}
            </b>
          </div>
          <div className="scoreline">
            <span className="muted">EEU ID</span>
            <b>{user.eeuId}</b>
          </div>
          <div className="scoreline">
            <span className="muted">Phone Number</span>
            <b>{user.phoneNumber || '—'}</b>
          </div>
          <div className="scoreline">
            <span className="muted">Role</span>
            <b>{user.role}</b>
          </div>
          <div className="scoreline">
            <span className="muted">Submitted</span>
            <b>{new Date(user.createdAt).toLocaleString()}</b>
          </div>
        </div>

        {!isRejected && (
          <p className="small" style={{ marginTop: '12px', marginBottom: 0 }}>
            Auto-checking every 3 seconds · Last checked: {lastChecked}
          </p>
        )}

        <div className="actions" style={{ marginTop: '16px' }}>
          <button
            type="button"
            className="btn secondary"
            onClick={checkNow}
            disabled={checking}
          >
            {checking ? 'Checking…' : 'Check Status Now'}
          </button>
          <button type="button" className="btn ghost" onClick={onLogout}>
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
