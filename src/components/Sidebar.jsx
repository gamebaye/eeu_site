import { EeuLogo } from './EeuLogo';

export function Sidebar({ summary, hasSiteCoords }) {
  const { scores } = summary;

  const navItems = [
    {
      href: '#site',
      step: '1',
      label: 'Site & GPS',
      badge: hasSiteCoords ? 'GPS set' : 'Setup',
      scored: hasSiteCoords,
    },
    {
      href: '#road',
      step: '2',
      label: 'Road (25%)',
      badge: `${scores.road} / 4`,
      scored: true,
    },
    {
      href: '#terrain',
      step: '3',
      label: 'Topography (25%)',
      badge: scores.terrain !== null ? `${scores.terrain} / 4` : '—',
      scored: scores.terrain !== null,
    },
    {
      href: '#climate',
      step: '4',
      label: 'Climate (20%)',
      badge: scores.climate !== null ? `${scores.climate} / 4` : '—',
      scored: scores.climate !== null,
    },
    {
      href: '#labor',
      step: '5',
      label: 'Labor (20%)',
      badge: `${scores.labor} / 4`,
      scored: true,
    },
    {
      href: '#remote',
      step: '6',
      label: 'Remoteness (10%)',
      badge: scores.remote !== null ? `${scores.remote} / 4` : '—',
      scored: scores.remote !== null,
    },
  ];

  return (
    <aside className="sidebar" aria-label="Assessment sections">
      <div className="sidebar-header">
        <EeuLogo size={38} />
        <p className="sidebar-tagline">
          Digital assessment aligned with EEU Site Category Study procedure
        </p>
      </div>

      <div className="sidebar-section-label">Assessment Forms</div>
      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <a key={item.href} href={item.href} className="nav-item">
            <span className="nav-item-label">
              <span className="nav-step-dot">{item.step}</span>
              <span>{item.label}</span>
            </span>
            <span className={`nav-badge ${item.scored ? 'scored' : ''}`}>
              {item.badge}
            </span>
          </a>
        ))}
      </nav>

      <div className="sidebar-section-label" style={{ marginTop: '16px' }}>
        Output
      </div>
      <nav className="sidebar-nav">
        <a href="#result" className="nav-item">
          <span className="nav-item-label">
            <span className="nav-step-dot">★</span>
            <span>Final Finding</span>
          </span>
          <span
            className={`nav-badge ${summary.category ? 'scored' : ''}`}
          >
            {summary.category ?? 'Pending'}
          </span>
        </a>
      </nav>

      <div className="sidebar-footer">
        <div>
          <strong>Website Developed By:</strong>
        </div>
        <div style={{ marginTop: '3px' }}>
          Eng. Gemechu Bayissa Benti (MBA, BSc)
          <div>
            Email:{' '}
            <a
              href="mailto:gemeppm@gmail.com"
              style={{ color: 'var(--eeu-green-dark)', textDecoration: 'none' }}
            >
              gemeppm@gmail.com
            </a>
          </div>
        </div>
        <div style={{ marginTop: '6px' }}>
          Abdi Bayisa (Junior Engineer)
          <div>
            Email:{' '}
            <a
              href="mailto:abdibaye0902@gmail.com"
              style={{ color: 'var(--eeu-green-dark)', textDecoration: 'none' }}
            >
              abdibaye0902@gmail.com
            </a>
          </div>
        </div>
        <div style={{ marginTop: '6px' }}>
          Flat Rate Price Manual, Sec. 13 (pp. 49–53)
        </div>
      </div>
    </aside>
  );
}
