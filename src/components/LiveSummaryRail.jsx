import { SCORE_LABELS, WEIGHTS } from '../utils/assessment';

export function LiveSummaryRail({
  summary,
  onSubmitAssessment,
  submitting,
  submitStatus,
  onPrint,
  onReset,
}) {
  const { scores, missing, total, category, categoryFactor } = summary;
  const isComplete = total !== null && missing.length === 0;

  return (
    <aside className="workspace-rail" aria-label="Live score summary">
      <div className="rail-card">
        <div className="rail-hero">
          <div className="kpi-label">Live Categorization</div>
          {total === null ? (
            <>
              <div className="big" style={{ fontSize: '22px', marginTop: '4px' }}>
                Incomplete
              </div>
              <div className="small" style={{ marginTop: '4px' }}>
                Missing: {missing.map((k) => SCORE_LABELS[k]).join(', ')}
              </div>
            </>
          ) : (
            <>
              <div className="big" style={{ marginTop: '4px' }}>
                {category}
              </div>
              <div style={{ marginTop: '6px' }}>
                <span className="pill">
                  Factor {categoryFactor.toFixed(2)} · {total.toFixed(2)} / 4.00
                </span>
              </div>
            </>
          )}
        </div>

        <h3 style={{ marginTop: 0 }}>Factor Breakdown</h3>
        <div>
          {Object.entries(scores).map(([key, value]) => (
            <div className="scoreline" key={key}>
              <span>
                {SCORE_LABELS[key]}{' '}
                <span className="muted">({Math.round(WEIGHTS[key] * 100)}%)</span>
              </span>
              <b>
                {value === null
                  ? '—'
                  : `${value}/4 (${(value * WEIGHTS[key]).toFixed(2)})`}
              </b>
            </div>
          ))}
          <div className="scoreline">
            <b>Total Weighted</b>
            <b>{total === null ? '—' : `${total.toFixed(2)} / 4.00`}</b>
          </div>
        </div>

        {submitStatus?.success && (
          <p className="small" style={{ color: 'var(--eeu-green-dark)', marginTop: '10px', marginBottom: 0, fontWeight: 650 }}>
            {submitStatus.success}
          </p>
        )}
        {submitStatus?.error && (
          <p className="small" style={{ color: 'var(--danger)', marginTop: '10px', marginBottom: 0 }}>
            {submitStatus.error}
          </p>
        )}

        <div className="rail-actions">
          <button
            className="btn sm"
            type="button"
            style={{ gridColumn: '1 / -1' }}
            onClick={onSubmitAssessment}
            disabled={submitting || !isComplete}
            title={!isComplete ? 'Complete all 5 scoring factors first' : undefined}
          >
            {submitting ? 'Submitting…' : 'Submit Assessment'}
          </button>
          <button
            className="btn green sm"
            type="button"
            onClick={onPrint}
            disabled={!isComplete}
            title={!isComplete ? 'Complete all 5 scoring factors first' : undefined}
          >
            Print / PDF
          </button>
          <button className="btn ghost sm" type="button" onClick={onReset}>
            Clear Form
          </button>
        </div>
      </div>
    </aside>
  );
}
