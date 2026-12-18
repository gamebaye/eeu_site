import { SCORE_LABELS, WEIGHTS } from '../utils/assessment';

const CATEGORY_DESCRIPTIONS = {
  'Category IV':
    'Urban execution condition for Addis Ababa / Sheger City Administration; overrides Categories I–III.',
  'Category I': 'Optimal condition.',
  'Category II': 'Moderate condition.',
  'Category III': 'Difficult condition.',
};

export function ResultSection({
  summary,
  onPrint,
  onDownloadJson,
  onDownloadCsv,
  onReset,
}) {
  const { scores, missing, total, category, categoryFactor } = summary;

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
      </div>

      <div className="actions" style={{ marginTop: '16px' }}>
        <button className="btn green" type="button" onClick={onPrint}>
          Print / Save as PDF
        </button>
        <button
          className="btn secondary"
          type="button"
          onClick={onDownloadJson}
        >
          Download assessment data (JSON)
        </button>
        <button className="btn secondary" type="button" onClick={onDownloadCsv}>
          Download score summary (CSV)
        </button>
        <button className="btn ghost" type="button" onClick={onReset}>
          Clear form
        </button>
      </div>
    </div>
  );
}
