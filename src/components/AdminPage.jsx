import { useCallback, useEffect, useState } from 'react';
import { EeuLogo } from './EeuLogo';
import {
  approveUser,
  deleteUser,
  fetchAdminUsers,
  loginAdmin,
  rejectUser,
} from '../utils/api';

const STATUS_FILTERS = [
  { id: 'pending', label: 'Pending' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'all', label: 'All' },
];

export function AdminPage({
  auth,
  onAuthenticated,
  onLogout,
  onNavigateHome,
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const [statusFilter, setStatusFilter] = useState('pending');
  const [search, setSearch] = useState('');
  const [users, setUsers] = useState([]);
  const [counts, setCounts] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  });
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const isAdmin = auth.authenticated && auth.kind === 'admin';

  const loadUsers = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingUsers(true);
    setActionError('');
    try {
      const data = await fetchAdminUsers({ status: statusFilter, q: search });
      setUsers(data.users || []);
      setCounts(
        data.counts || { total: 0, pending: 0, approved: 0, rejected: 0 }
      );
    } catch (err) {
      setActionError(err.message);
    } finally {
      setLoadingUsers(false);
    }
  }, [isAdmin, statusFilter, search]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  async function handleAdminLogin(e) {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      const session = await loginAdmin({ email, password });
      onAuthenticated(session);
      setPassword('');
    } catch (err) {
      setLoginError(err.message);
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleApprove(user) {
    setBusyId(user.id);
    setActionError('');
    try {
      await approveUser(user.id);
      await loadUsers();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleRejectSubmit(user) {
    setBusyId(user.id);
    setActionError('');
    try {
      await rejectUser(user.id, rejectReason);
      setRejectingId(null);
      setRejectReason('');
      await loadUsers();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(user) {
    if (
      !window.confirm(
        `Remove ${user.firstName} ${user.lastName} (${user.eeuId}) permanently?`
      )
    ) {
      return;
    }
    setBusyId(user.id);
    setActionError('');
    try {
      await deleteUser(user.id);
      await loadUsers();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  if (!isAdmin) {
    return (
      <div className="auth-shell">
        <div className="auth-card">
          <div className="auth-header">
            <EeuLogo size={42} />
            <button
              type="button"
              className="btn ghost sm"
              onClick={onNavigateHome}
            >
              User Sign In
            </button>
          </div>

          <h1 className="auth-title">Administrator Review Login</h1>
          <p className="auth-subtitle">
            Sign in with the configured administrator email and password to
            review and approve user requests.
          </p>

          {!auth.adminConfigured && (
            <div className="notice" style={{ marginBottom: '14px' }}>
              <b>Configuration required:</b> Set <code>ADMIN_EMAIL</code> and{' '}
              <code>ADMIN_PASSWORD</code> in <code>.env</code> and restart the
              server before signing in.
            </div>
          )}

          {loginError && (
            <div
              className="error"
              role="alert"
              style={{ marginBottom: '14px', marginTop: 0 }}
            >
              {loginError}
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="auth-form">
            <div className="field">
              <label htmlFor="admin-email">Admin Email</label>
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@eeu.gov.et"
                autoComplete="email"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="admin-password">Admin Password</label>
              <input
                id="admin-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                autoComplete="current-password"
                required
              />
            </div>

            <button
              type="submit"
              className="btn"
              style={{ width: '100%', padding: '10px 14px' }}
              disabled={loginLoading}
            >
              {loginLoading ? 'Signing in…' : 'Sign In to Admin Portal'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-shell">
      <header className="topbar">
        <div className="topbar-left">
          <EeuLogo size={36} />
          <div className="topbar-title-group" style={{ marginLeft: '6px' }}>
            <h1 className="topbar-title">Admin Approval Dashboard</h1>
            <div className="topbar-meta">
              <span>Signed in as {auth.admin?.email}</span>
            </div>
          </div>
        </div>
        <div className="topbar-actions">
          <button
            type="button"
            className="btn secondary sm"
            onClick={onNavigateHome}
          >
            Open Assessment Tool
          </button>
          <button type="button" className="btn ghost sm" onClick={onLogout}>
            Sign Out
          </button>
        </div>
      </header>

      <main className="dashboard-content" style={{ maxWidth: '1240px' }}>
        <div className="kpi-strip">
          <div className="kpi-card highlight">
            <span className="kpi-label">Pending Review</span>
            <span className="kpi-value orange">{counts.pending}</span>
            <span className="kpi-sub">Awaiting administrator decision</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Approved Users</span>
            <span className="kpi-value">{counts.approved}</span>
            <span className="kpi-sub">Authorized to access tool</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Rejected</span>
            <span className="kpi-value" style={{ color: '#b33025' }}>
              {counts.rejected}
            </span>
            <span className="kpi-sub">Declined access requests</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Total Registered</span>
            <span className="kpi-value">{counts.total}</span>
            <span className="kpi-sub">All submitted accounts</span>
          </div>
        </div>

        <section className="card">
          <div className="card-header">
            <div className="card-title-row">
              <span className="card-num">✓</span>
              <div>
                <h2>User Access Requests</h2>
                <p className="card-subtitle">
                  Review submitted First Name, Father Name, EEU ID, Phone Number,
                  and Role before approving login access
                </p>
              </div>
            </div>
            <button
              type="button"
              className="btn secondary sm"
              onClick={loadUsers}
              disabled={loadingUsers}
            >
              {loadingUsers ? 'Refreshing…' : 'Refresh'}
            </button>
          </div>

          <div className="admin-toolbar">
            <div className="filter-pills" role="tablist" aria-label="Status filter">
              {STATUS_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === f.id}
                  className={`filter-pill ${statusFilter === f.id ? 'active' : ''}`}
                  onClick={() => setStatusFilter(f.id)}
                >
                  {f.label} (
                  {f.id === 'all' ? counts.total : counts[f.id] ?? 0})
                </button>
              ))}
            </div>

            <div className="admin-search">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, EEU ID, phone, or role…"
                aria-label="Search submitted users"
              />
            </div>
          </div>

          {actionError && (
            <div className="error" role="alert" style={{ marginBottom: '12px' }}>
              {actionError}
            </div>
          )}

          {users.length === 0 ? (
            <div className="subpanel" style={{ textAlign: 'center', padding: '28px' }}>
              <p className="muted" style={{ margin: 0 }}>
                {loadingUsers
                  ? 'Loading user submissions…'
                  : 'No user submissions match the current filter.'}
              </p>
            </div>
          ) : (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Full Name</th>
                    <th>EEU ID</th>
                    <th>Phone</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Submitted</th>
                    <th>Review Info</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id}>
                      <td>
                        <b>
                          {user.firstName} {user.lastName}
                        </b>
                      </td>
                      <td>
                        <code className="id-chip">{user.eeuId}</code>
                      </td>
                      <td className="small">
                        {user.phoneNumber ? (
                          <a
                            href={`tel:${user.phoneNumber}`}
                            style={{ color: 'var(--eeu-green-dark)' }}
                          >
                            {user.phoneNumber}
                          </a>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>{user.role}</td>
                      <td>
                        <span className={`status-pill ${user.status}`}>
                          {user.status}
                        </span>
                      </td>
                      <td className="small">
                        {new Date(user.createdAt).toLocaleString()}
                      </td>
                      <td className="small">
                        {user.reviewedAt ? (
                          <div>
                            <div>{user.reviewedBy}</div>
                            <div>
                              {new Date(user.reviewedAt).toLocaleString()}
                            </div>
                            {user.rejectionReason && (
                              <div style={{ color: '#b33025' }}>
                                Reason: {user.rejectionReason}
                              </div>
                            )}
                          </div>
                        ) : (
                          'Not reviewed'
                        )}
                      </td>
                      <td>
                        {rejectingId === user.id ? (
                          <div className="reject-inline">
                            <input
                              value={rejectReason}
                              onChange={(e) => setRejectReason(e.target.value)}
                              placeholder="Optional reason"
                              aria-label="Rejection reason"
                            />
                            <div className="actions" style={{ marginTop: '6px' }}>
                              <button
                                type="button"
                                className="btn danger sm"
                                disabled={busyId === user.id}
                                onClick={() => handleRejectSubmit(user)}
                              >
                                Confirm Reject
                              </button>
                              <button
                                type="button"
                                className="btn ghost sm"
                                onClick={() => {
                                  setRejectingId(null);
                                  setRejectReason('');
                                }}
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="table-actions">
                            {user.status !== 'approved' && (
                              <button
                                type="button"
                                className="btn sm"
                                disabled={busyId === user.id}
                                onClick={() => handleApprove(user)}
                              >
                                Approve
                              </button>
                            )}
                            {user.status !== 'rejected' && (
                              <button
                                type="button"
                                className="btn danger sm"
                                disabled={busyId === user.id}
                                onClick={() => {
                                  setRejectingId(user.id);
                                  setRejectReason('');
                                }}
                              >
                                {user.status === 'approved' ? 'Revoke' : 'Reject'}
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn ghost sm"
                              disabled={busyId === user.id}
                              onClick={() => handleDelete(user)}
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
