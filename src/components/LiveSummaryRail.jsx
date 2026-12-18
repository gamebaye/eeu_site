import { SCORE_LABELS, WEIGHTS } from '../utils/assessment';

export function LiveSummaryRail({
  summary,
  onPrint,
  onDownloadJson,
  onDownloadCsv,
  onReset,
}) {
  const { scores, missing, total, category, categoryFactor } = summary;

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

        <div className="rail-actions">
          <button className="btn green sm" type="button" onClick={onPrint}>
            Print / PDF
          </button>
          <button
            className="btn secondary sm"
            type="button"
            onClick={onDownloadJson}
          >
            JSON
          </button>
          <button
            className="btn secondary sm"
            type="button"
            onClick={onDownloadCsv}
          >
            CSV
          </button>
          <button className="btn ghost sm" type="button" onClick={onReset}>
            Clear Form
          </button>
        </div>
      </div>
    </aside>
  );
}
