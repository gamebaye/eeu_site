import { useState } from 'react';

export function AccountApprovalSection() {
  const [expanded, setExpanded] = useState(false);

  return (
    <section
      id="account-approval"
      className="card"
      aria-labelledby="approval-title"
    >
      <div
        className="card-header"
        style={{ marginBottom: expanded ? '14px' : 0, paddingBottom: expanded ? '12px' : 0, borderBottom: expanded ? '1px solid #edf3ee' : 'none' }}
      >
        <div className="card-title-row">
          <span className="card-num">ID</span>
          <div>
            <h2 id="approval-title">Account Registration &amp; Approval</h2>
            <p className="card-subtitle">
              Administrator verification required · Approval hotline:{' '}
              <strong>0911126765</strong>
            </p>
          </div>
        </div>
        <button
          type="button"
          className="approval-toggle"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
        >
          {expanded ? 'Hide details' : 'Show details'}
        </button>
      </div>

      {expanded && (
        <div>
          <div className="approval-grid">
            <div>
              <p style={{ margin: '0 0 6px', fontSize: '13px' }}>
                Access to the EEU Site Category Assessment system is subject to
                administrator verification and approval.
              </p>
              <ol className="approval-ol">
                <li>
                  Provide your full name and six-digit Organization ID through
                  the official registration process.
                </li>
                <li>
                  After submitting your registration, contact the
                  administrator to verify your Organization ID and request
                  approval.
                </li>
                <li>
                  Your account remains pending until the administrator approves
                  it. Access will be granted only after successful verification.
                </li>
              </ol>
            </div>
            <div className="approval-box">
              <p style={{ margin: '0 0 4px', fontSize: '12.5px' }}>
                <b>Call for approval</b>
              </p>
              <p className="approval-num">0911126765</p>
              <a className="btn green sm" href="tel:0911126765">
                Call administrator
              </a>
            </div>
          </div>
          <p className="small" style={{ marginTop: '12px', marginBottom: 0 }}>
            <b>System setup note:</b> This information panel does not itself
            create or approve accounts. Secure registration, administrator
            approval/rejection, account suspension, and PIN reset must be
            connected to a server-side authentication service and database
            before the website is used for controlled access. Do not enter a PIN
            into an HTML-only demonstration page.
          </p>
        </div>
      )}
    </section>
  );
}
