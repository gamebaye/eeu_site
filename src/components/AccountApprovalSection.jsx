export function AccountApprovalSection() {
  return (
    <section id="account-approval" aria-labelledby="approval-title">
      <h2 id="approval-title">Account Registration &amp; Approval</h2>
      <p>
        Access to the EEU Site Category Assessment system is subject to
        administrator verification and approval.
      </p>
      <ol>
        <li>
          Provide your full name and six-digit Organization ID through the
          official registration process.
        </li>
        <li>
          After submitting your registration, contact the administrator to verify
          your Organization ID and request approval.
        </li>
        <li>
          Your account remains pending until the administrator approves it.
          Access will be granted only after successful verification.
        </li>
      </ol>
      <div className="approval-box">
        <p style={{ margin: '0 0 6px' }}>
          <b>Call for approval</b>
        </p>
        <p className="approval-num">0911126765</p>
        <a
          className="btn green"
          href="tel:0911126765"
          style={{ display: 'inline-block', textDecoration: 'none' }}
        >
          Call administrator
        </a>
      </div>
      <p className="small" style={{ marginTop: '12px' }}>
        <b>System setup note:</b> This information panel does not itself create
        or approve accounts. Secure registration, administrator
        approval/rejection, account suspension, and PIN reset must be connected
        to a server-side authentication service and database before the website
        is used for controlled access. Do not enter a PIN into an HTML-only
        demonstration page.
      </p>
    </section>
  );
}
