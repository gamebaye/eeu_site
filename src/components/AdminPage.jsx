import { useCallback, useEffect, useState } from 'react';
import { EeuLogo } from './EeuLogo';
import { SCORE_LABELS, WEIGHTS } from '../utils/assessment';
import {
  approveUser,
  deleteAdminAssessment,
  deleteUser,
  fetchAdminAssessments,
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
  onOpenAssessment,
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const [adminTab, setAdminTab] = useState('users'); // 'users' | 'assessments'
  const [statusFilter, setStatusFilter] = useState('pending');
  const [search, setSearch] = useState('');
  const [users, setUsers] = useState([]);
  const [counts, setCounts] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    assessments: 0,
  });
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  // Assessments tab state
  const [selectedUser, setSelectedUser] = useState(null);
  const [assessmentSearch, setAssessmentSearch] = useState('');
  const [assessments, setAssessments] = useState([]);
  const [loadingAssessments, setLoadingAssessments] = useState(false);
  const [inspectedAssessment, setInspectedAssessment] = useState(null);

  const isAdmin = auth.authenticated && auth.kind === 'admin';

  const loadUsers = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingUsers(true);
    setActionError('');
    try {
      const data = await fetchAdminUsers({ status: statusFilter, q: search });
      setUsers(data.users || []);
      setCounts(
        data.counts || {
          total: 0,
          pending: 0,
          approved: 0,
          rejected: 0,
          assessments: 0,
        }
      );
    } catch (err) {
      setActionError(err.message);
    } finally {
      setLoadingUsers(false);
    }
  }, [isAdmin, statusFilter, search]);

  const loadAssessments = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingAssessments(true);
    setActionError('');
    try {
      const data = await fetchAdminAssessments({
        userId: selectedUser?.id || null,
        q: assessmentSearch,
      });
      setAssessments(data.assessments || []);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setLoadingAssessments(false);
    }
  }, [isAdmin, selectedUser, assessmentSearch]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    if (adminTab === 'assessments') {
      loadAssessments();
    }
  }, [adminTab, loadAssessments]);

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
        `Remove ${user.firstName} ${user.lastName} (${user.eeuId}) and all their submitted assessments permanently?`
      )
    ) {
      return;
    }
    setBusyId(user.id);
    setActionError('');
    try {
      await deleteUser(user.id);
      if (selectedUser?.id === user.id) {
        setSelectedUser(null);
      }
      await loadUsers();
      if (adminTab === 'assessments') {
        await loadAssessments();
      }
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteAssessment(item) {
    if (!window.confirm(`Delete submitted assessment #${item.id}?`)) {
      return;
    }
    setBusyId(`a-${item.id}`);
    setActionError('');
    try {
      await deleteAdminAssessment(item.id);
      if (inspectedAssessment?.id === item.id) {
        setInspectedAssessment(null);
      }
      await Promise.all([loadAssessments(), loadUsers()]);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  function handleViewUserSubmissions(user) {
    setSelectedUser(user);
    setInspectedAssessment(null);
    setAdminTab('assessments');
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
            <h1 className="topbar-title">Admin Review Dashboard</h1>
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
            <span className="kpi-label">Total Users</span>
            <span className="kpi-value">{counts.total}</span>
            <span className="kpi-sub">{counts.rejected} rejected</span>
          </div>
          <div className="kpi-card highlight">
            <span className="kpi-label">Submitted Assessments</span>
            <span className="kpi-value">{counts.assessments}</span>
            <span className="kpi-sub">Stored site category reports</span>
          </div>
        </div>

        <div className="admin-view-tabs" role="tablist" aria-label="Admin sections">
          <button
            type="button"
            role="tab"
            aria-selected={adminTab === 'users'}
            className={`filter-pill ${adminTab === 'users' ? 'active' : ''}`}
            onClick={() => setAdminTab('users')}
          >
            Users &amp; Approvals ({counts.total})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={adminTab === 'assessments'}
            className={`filter-pill ${adminTab === 'assessments' ? 'active' : ''}`}
            onClick={() => {
              setAdminTab('assessments');
            }}
          >
            Submitted Assessments ({counts.assessments})
          </button>
        </div>

        {adminTab === 'users' ? (
          <section className="card">
            <div className="card-header">
              <div className="card-title-row">
                <span className="card-num">✓</span>
                <div>
                  <h2>User Access Requests</h2>
                  <p className="card-subtitle">
                    Review submitted First Name, Father Name, EEU ID, Phone
                    Number, and Role, or inspect each user&apos;s submitted
                    assessments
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
                      <th>Submissions</th>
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
                        <td>
                          <button
                            type="button"
                            className="btn secondary sm"
                            onClick={() => handleViewUserSubmissions(user)}
                          >
                            View Data ({user.assessmentCount ?? 0})
                          </button>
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
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <section className="card">
              <div className="card-header">
                <div className="card-title-row">
                  <span className="card-num">★</span>
                  <div>
                    <h2>
                      {selectedUser
                        ? `Submitted Assessments — ${selectedUser.firstName} ${selectedUser.lastName}`
                        : 'All Submitted Site Assessments'}
                    </h2>
                    <p className="card-subtitle">
                      {selectedUser
                        ? `EEU ID: ${selectedUser.eeuId} · Phone: ${selectedUser.phoneNumber || '—'} · Role: ${selectedUser.role}`
                        : 'Inspect site category assessment data submitted by approved users'}
                    </p>
                  </div>
                </div>
                <div className="card-badges">
                  {selectedUser && (
                    <button
                      type="button"
                      className="btn ghost sm"
                      onClick={() => {
                        setSelectedUser(null);
                        setInspectedAssessment(null);
                      }}
                    >
                      Show All Users
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn secondary sm"
                    onClick={loadAssessments}
                    disabled={loadingAssessments}
                  >
                    {loadingAssessments ? 'Refreshing…' : 'Refresh'}
                  </button>
                </div>
              </div>

              <div className="admin-toolbar">
                <div className="admin-search" style={{ maxWidth: '420px' }}>
                  <input
                    type="search"
                    value={assessmentSearch}
                    onChange={(e) => setAssessmentSearch(e.target.value)}
                    placeholder="Search project, region, office, category, or user…"
                    aria-label="Search submitted assessments"
                  />
                </div>
              </div>

              {actionError && (
                <div className="error" role="alert" style={{ marginBottom: '12px' }}>
                  {actionError}
                </div>
              )}

              {assessments.length === 0 ? (
                <div className="subpanel" style={{ textAlign: 'center', padding: '28px' }}>
                  <p className="muted" style={{ margin: 0 }}>
                    {loadingAssessments
                      ? 'Loading submitted assessments…'
                      : 'No submitted assessment data found.'}
                  </p>
                </div>
              ) : (
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Submitted By</th>
                        <th>Project / Segment</th>
                        <th>Location &amp; Office</th>
                        <th>Score &amp; Category</th>
                        <th>Submitted At</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {assessments.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <code className="id-chip">#{item.id}</code>
                          </td>
                          <td>
                            {item.user ? (
                              <div>
                                <b>
                                  {item.user.firstName} {item.user.lastName}
                                </b>
                                <div className="small">
                                  {item.user.eeuId} · {item.user.role}
                                </div>
                              </div>
                            ) : (
                              <span className="small">
                                Admin ({item.submittedByAdminEmail})
                              </span>
                            )}
                          </td>
                          <td>
                            <b>{item.project || 'Untitled project'}</b>
                            {item.assessmentDate && (
                              <div className="small">Date: {item.assessmentDate}</div>
                            )}
                          </td>
                          <td className="small">
                            {[item.region, item.zone, item.woreda, item.town]
                              .filter(Boolean)
                              .join(', ') || '—'}
                            {item.office && <div>{item.office}</div>}
                          </td>
                          <td>
                            {item.category ? (
                              <div>
                                <span className="status-pill approved">
                                  {item.category}
                                </span>
                                <div className="small" style={{ marginTop: '3px' }}>
                                  {item.totalScore !== null
                                    ? `${Number(item.totalScore).toFixed(2)} / 4.00`
                                    : '—'}
                                  {item.categoryFactor !== null
                                    ? ` · Factor ${Number(item.categoryFactor).toFixed(2)}`
                                    : ''}
                                </div>
                              </div>
                            ) : (
                              <span className="status-pill">Partial</span>
                            )}
                          </td>
                          <td className="small">
                            {new Date(item.createdAt).toLocaleString()}
                          </td>
                          <td>
                            <div className="table-actions">
                              <button
                                type="button"
                                className="btn secondary sm"
                                onClick={() => setInspectedAssessment(item)}
                              >
                                Inspect
                              </button>
                              {onOpenAssessment && (
                                <button
                                  type="button"
                                  className="btn sm"
                                  onClick={() => onOpenAssessment(item)}
                                >
                                  Open &amp; Print
                                </button>
                              )}
                              <button
                                type="button"
                                className="btn ghost sm"
                                disabled={busyId === `a-${item.id}`}
                                onClick={() => handleDeleteAssessment(item)}
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {inspectedAssessment && (
              <AssessmentDetailPanel
                assessment={inspectedAssessment}
                onClose={() => setInspectedAssessment(null)}
                onOpenAssessment={onOpenAssessment}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
}

function AssessmentDetailPanel({ assessment, onClose, onOpenAssessment }) {
  const f = assessment.formData || {};
  const scores = assessment.scoresData || {};
  const signOff = f.signOff || {};

  return (
    <section className="card">
      <div className="card-header">
        <div className="card-title-row">
          <span className="card-num">#{assessment.id}</span>
          <div>
            <h2>{f.project || 'Untitled Site Assessment'}</h2>
            <p className="card-subtitle">
              {assessment.user
                ? `Submitted by ${assessment.user.firstName} ${assessment.user.lastName} (${assessment.user.eeuId}, ${assessment.user.role}, ${assessment.user.phoneNumber || 'No phone'})`
                : `Submitted by Admin (${assessment.submittedByAdminEmail})`}{' '}
              · {new Date(assessment.createdAt).toLocaleString()}
            </p>
          </div>
        </div>
        <div className="card-badges">
          {onOpenAssessment && (
            <button
              type="button"
              className="btn sm"
              onClick={() => onOpenAssessment(assessment)}
            >
              Open &amp; Print Report
            </button>
          )}
          <button type="button" className="btn ghost sm" onClick={onClose}>
            Close
          </button>
        </div>
      </div>

      <div className="grid">
        <div className="subpanel" style={{ marginTop: 0 }}>
          <h3>Site Identification &amp; Line Details</h3>
          <div className="scoreline">
            <span className="muted">Region / Zone / Woreda / Town</span>
            <b>
              {[f.region, f.zone, f.woreda, f.town].filter(Boolean).join(', ') ||
                '—'}
            </b>
          </div>
          <div className="scoreline">
            <span className="muted">Nearby Regional / Coordination Office</span>
            <b>{f.office || '—'}</b>
          </div>
          <div className="scoreline">
            <span className="muted">Office GPS</span>
            <b>
              {f.olat && f.olon ? `${f.olat}, ${f.olon}` : '—'}
            </b>
          </div>
          <div className="scoreline">
            <span className="muted">MV Km / LV Km</span>
            <b>
              {f.mvKm || '—'} km · {f.lvKm || '—'} km
            </b>
          </div>
          <div className="scoreline">
            <span className="muted">Addis Ababa / Sheger Urban</span>
            <b>{f.urban === 'yes' ? 'Yes (Cat. IV)' : 'No'}</b>
          </div>
          <div className="scoreline">
            <span className="muted">Center GPS</span>
            <b>
              {f.clat && f.clon ? `${f.clat}, ${f.clon}` : '—'}
            </b>
          </div>
          <div className="scoreline">
            <span className="muted">MV Tapping → Dead-End GPS</span>
            <b>
              {f.tlat && f.tlon ? `${f.tlat}, ${f.tlon}` : '—'} →{' '}
              {f.dlat && f.dlon ? `${f.dlat}, ${f.dlon}` : '—'}
            </b>
          </div>
          <div className="scoreline">
            <span className="muted">Elevations (Tapping / Dead-End)</span>
            <b>
              {f.telev || '—'} m / {f.delev || '—'} m
            </b>
          </div>
        </div>

        <div className="subpanel" style={{ marginTop: 0 }}>
          <h3>Weighted Factor Scores &amp; Result</h3>
          {Object.entries(WEIGHTS).map(([key, weight]) => {
            const val = scores[key] ?? null;
            return (
              <div className="scoreline" key={key}>
                <span>
                  {SCORE_LABELS[key]} ({Math.round(weight * 100)}%)
                </span>
                <b>
                  {val === null
                    ? '—'
                    : `${val} / 4 → ${(val * weight).toFixed(2)}`}
                </b>
              </div>
            );
          })}
          <div className="scoreline">
            <b>Total Weighted Score</b>
            <b>
              {assessment.totalScore !== null
                ? `${Number(assessment.totalScore).toFixed(2)} / 4.00`
                : '—'}
            </b>
          </div>
          <div className="scoreline">
            <b>Applicable Category</b>
            <b>
              {assessment.category
                ? `${assessment.category} (Factor ${Number(assessment.categoryFactor).toFixed(2)})`
                : 'Incomplete'}
            </b>
          </div>
        </div>
      </div>

      <div className="grid" style={{ marginTop: '12px' }}>
        <div className="subpanel" style={{ marginTop: 0 }}>
          <h3>Engineering Notes &amp; Measurements</h3>
          <div className="scoreline">
            <span className="muted">Road</span>
            <b>
              Score {f.roadScore || '—'} · {f.roadRemark || f.roadNote || '—'}
            </b>
          </div>
          <div className="scoreline">
            <span className="muted">Topography</span>
            <b>
              Dist {f.distance || '—'} m · ΔE {f.diff || '—'} m · Slope{' '}
              {f.slope || '—'}%
            </b>
          </div>
          <div className="scoreline">
            <span className="muted">Climate</span>
            <b>
              {f.temp || '—'} °C · RH {f.rh || '—'}% · THI {f.thi || '—'}
            </b>
          </div>
          <div className="scoreline">
            <span className="muted">Labor</span>
            <b>
              Score {f.laborScore || '—'} · {f.laborRemark || f.laborNote || '—'}
            </b>
          </div>
          <div className="scoreline">
            <span className="muted">Remoteness</span>
            <b>
              {f.officeKm || '—'} km · {f.remoteNote || '—'}
            </b>
          </div>
        </div>

        <div className="subpanel" style={{ marginTop: 0 }}>
          <h3>Sign-off Entries</h3>
          {[
            { key: 'preparedBy', label: 'Prepared by' },
            { key: 'checkedBy', label: 'Checked by' },
            { key: 'approvedBy', label: 'Approved by' },
          ].map((grp) => {
            const filled = (signOff[grp.key] || []).filter(
              (r) => (r.name || '').trim() || (r.role || '').trim()
            );
            return (
              <div className="scoreline" key={grp.key}>
                <span className="muted">{grp.label}</span>
                <b>
                  {filled.length
                    ? filled
                        .map((r) =>
                          [r.name, r.role].filter(Boolean).join(' — ')
                        )
                        .join('; ')
                    : '—'}
                </b>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
