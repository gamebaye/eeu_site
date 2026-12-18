import { EeuLogo } from './EeuLogo';

export function Topbar({
  project,
  date,
  urban,
  auth,
  onPrint,
  onDownloadJson,
  onDownloadCsv,
  onReset,
  onNavigateAdmin,
  onLogout,
}) {
  const accountLabel =
    auth?.kind === 'admin'
      ? `Admin: ${auth.admin?.email}`
      : auth?.user
        ? `${auth.user.firstName} ${auth.user.lastName} · ${auth.user.eeuId} (${auth.user.role})`
        : '';

  return (
    <>
      <header className="topbar">
        <div className="topbar-left">
          <div className="topbar-mobile-brand">
            <EeuLogo size={34} showWordmark={false} />
          </div>
          <div className="topbar-title-group">
            <h1 className="topbar-title">
              {project.trim() || 'EEU Site Category Assessment'}
            </h1>
            <div className="topbar-meta">
              <span>{date || 'No date set'}</span>
              {accountLabel && <span>· {accountLabel}</span>}
              {urban === 'yes' && (
                <span className="chip urban">
                  Addis Ababa / Sheger Urban Override (Cat. IV)
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="topbar-actions">
          <button className="btn ghost sm" type="button" onClick={onDownloadJson}>
            Export JSON
          </button>
          <button className="btn ghost sm" type="button" onClick={onDownloadCsv}>
            Export CSV
          </button>
          <button className="btn green sm" type="button" onClick={onPrint}>
            Print / PDF
          </button>
          <button className="btn secondary sm" type="button" onClick={onReset}>
            Clear
          </button>
          {auth?.kind === 'admin' && (
            <button
              className="btn secondary sm"
              type="button"
              onClick={onNavigateAdmin}
            >
              Admin Panel
            </button>
          )}
          <button className="btn ghost sm" type="button" onClick={onLogout}>
            Sign Out
          </button>
        </div>
      </header>

      <nav className="mobile-nav" aria-label="Quick section jump">
        <a href="#site">1. Site &amp; GPS</a>
        <a href="#road">2. Road</a>
        <a href="#terrain">3. Topography</a>
        <a href="#climate">4. Climate</a>
        <a href="#labor">5. Labor</a>
        <a href="#remote">6. Remoteness</a>
        <a href="#result">Final Result</a>
      </nav>
    </>
  );
}
