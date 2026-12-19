import { SCORE_LABELS, WEIGHTS, hasAnyFilled } from '../utils/assessment';

const CATEGORY_DESCRIPTIONS = {
  'Category IV':
    'Urban execution condition for Addis Ababa / Sheger City Administration; overrides Categories I–III.',
  'Category I': 'Optimal condition.',
  'Category II': 'Moderate condition.',
  'Category III': 'Difficult condition.',
};

const SIGN_OFF_GROUPS = [
  { key: 'preparedBy', title: 'Prepared by' },
  { key: 'checkedBy', title: 'Checked by' },
  { key: 'approvedBy', title: 'Approved by' },
];

export function ResultSection({
  summary,
  signOff,
  onSignOffChange,
  onAddSignOffRow,
  onRemoveSignOffRow,
  onSubmitAssessment,
  submitting,
  submitStatus,
  onPrint,
  onReset,
}) {
  const { scores, missing, total, category, categoryFactor } = summary;
  const isComplete = total !== null && missing.length === 0;
  const hasAnySignOff = SIGN_OFF_GROUPS.some((group) =>
    (signOff?.[group.key] || []).some((entry) =>
      hasAnyFilled(entry.name, entry.role)
    )
  );

  return (
    <div className="result card" id="result">
      <div className="card-header">
        <div className="card-title-row">
          <span className="card-num">★</span>
          <div>
            <h2>Final finding — Weighted category calculation</h2>
            <p className="card-subtitle">
              Weighted factor summary, category assignment, and report export
            </p>
          </div>
        </div>
        {category && (
          <div className="card-badges">
            <span className="chip score-ok">{category}</span>
          </div>
        )}
      </div>

      <div id="resultBody">
        {Object.entries(scores).map(([key, value]) => (
          <div className="scoreline" key={key}>
            <span>
              {SCORE_LABELS[key]}{' '}
              <span className="muted">({Math.round(WEIGHTS[key] * 100)}%)</span>
            </span>
            <b>
              {value === null
                ? 'Not entered'
                : `${value} / 4 → ${(value * WEIGHTS[key]).toFixed(2)}`}
            </b>
          </div>
        ))}

        <div className="scoreline">
          <b>Total weighted score</b>
          <b>{total === null ? '—' : `${total.toFixed(2)} / 4.00`}</b>
        </div>

        {total === null ? (
          <p className="error">
            Complete these scoring inputs to determine the final category:{' '}
            {missing.map((key) => SCORE_LABELS[key]).join(', ')}.
          </p>
        ) : (
          <div className="subpanel">
            <div className="kpi-label">Applicable category</div>
            <div className="big" style={{ marginTop: '4px' }}>
              {category}
            </div>
            <p style={{ margin: '8px 0' }}>
              <span className="pill">
                Category factor {categoryFactor.toFixed(2)}
              </span>
            </p>
            <p className="muted" style={{ margin: '4px 0' }}>
              {CATEGORY_DESCRIPTIONS[category]}
            </p>
            <p className="small" style={{ margin: '4px 0 0' }}>
              Only one category factor applies. Do not combine or cumulatively
              apply category factors.
            </p>
          </div>
        )}

        <h3 style={{ marginTop: '18px' }}>Scoring summary</h3>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Factor</th>
                <th>Score</th>
                <th>Weight</th>
                <th>Weighted</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(scores).map(([key, value]) => (
                <tr key={key}>
                  <td>{SCORE_LABELS[key]}</td>
                  <td>{value ?? '—'}</td>
                  <td>{WEIGHTS[key].toFixed(2)}</td>
                  <td>
                    {value === null ? '—' : (value * WEIGHTS[key]).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className={`signoff-section ${hasAnySignOff ? '' : 'print-empty'}`}>
          <div className="signoff-section-header">
            <h3 style={{ margin: 0 }}>Sign-off &amp; Verification</h3>
            <span className="small">All fields optional</span>
          </div>

          <div className="signoff-groups">
            {SIGN_OFF_GROUPS.map((group) => {
              const entries = signOff?.[group.key] || [];
              return (
                <div key={group.key} className="subpanel signoff-card">
                  <div className="signoff-card-header">
                    <h4 className="signoff-title">{group.title}</h4>
                    <button
                      type="button"
                      className="btn ghost sm signoff-add-btn"
                      onClick={() => onAddSignOffRow(group.key)}
                    >
                      + Add
                    </button>
                  </div>

                  <div className="signoff-col-headers" aria-hidden="true">
                    <span />
                    <span>Name</span>
                    <span>Role</span>
                    <span>Sign</span>
                    <span />
                  </div>

                  <div className="signoff-rows">
                    {entries.map((entry, idx) => (
                      <div key={idx} className="signoff-row">
                        <span className="signoff-index">{idx + 1}.</span>
                        <div className="field">
                          <label
                            htmlFor={`${group.key}-name-${idx}`}
                            className="signoff-field-label"
                          >
                            Name
                          </label>
                          <input
                            id={`${group.key}-name-${idx}`}
                            value={entry.name}
                            onChange={(e) =>
                              onSignOffChange(
                                group.key,
                                idx,
                                'name',
                                e.target.value
                              )
                            }
                          />
                        </div>
                        <div className="field">
                          <label
                            htmlFor={`${group.key}-role-${idx}`}
                            className="signoff-field-label"
                          >
                            Role
                          </label>
                          <input
                            id={`${group.key}-role-${idx}`}
                            value={entry.role}
                            onChange={(e) =>
                              onSignOffChange(
                                group.key,
                                idx,
                                'role',
                                e.target.value
                              )
                            }
                          />
                        </div>
                        <div className="field">
                          <span className="signoff-field-label">Sign</span>
                          <div
                            className="signoff-sign-field"
                            aria-label={`${group.title} ${idx + 1} Signature space`}
                          />
                        </div>
                        {entries.length > 1 ? (
                          <button
                            type="button"
                            className="btn ghost sm signoff-remove-btn"
                            title="Remove row"
                            aria-label={`Remove ${group.title} row ${idx + 1}`}
                            onClick={() => onRemoveSignOffRow(group.key, idx)}
                          >
                            ×
                          </button>
                        ) : (
                          <span className="signoff-remove-spacer" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {submitStatus?.error && (
        <div className="error" role="alert" style={{ marginTop: '14px' }}>
          {submitStatus.error}
        </div>
      )}

      {submitStatus?.success && (
        <div className="notice" role="status" style={{ marginTop: '14px', borderLeftColor: 'var(--eeu-green-dark)', background: 'var(--eeu-green-soft)', borderColor: 'var(--eeu-green)', color: 'var(--eeu-green-dark)' }}>
          {submitStatus.success}
        </div>
      )}

      {!isComplete && (
        <p className="small" style={{ color: 'var(--eeu-orange-dark)', marginTop: '12px', marginBottom: 0, fontWeight: 600 }}>
          Complete all 5 scoring factors ({5 - missing.length} / 5 completed) to enable Submit and Print.
        </p>
      )}

      <div className="actions" style={{ marginTop: '16px' }}>
        <button
          className="btn"
          type="button"
          onClick={onSubmitAssessment}
          disabled={submitting || !isComplete}
          title={!isComplete ? 'Complete all 5 scoring factors first' : undefined}
        >
          {submitting ? 'Submitting…' : 'Submit Assessment'}
        </button>
        <button
          className="btn green"
          type="button"
          onClick={onPrint}
          disabled={!isComplete}
          title={!isComplete ? 'Complete all 5 scoring factors first' : undefined}
        >
          Print / Save as PDF
        </button>
        <button className="btn ghost" type="button" onClick={onReset}>
          Clear form
        </button>
      </div>
    </div>
  );
}
