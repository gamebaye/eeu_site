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
    <div className="result" id="result">
      <h2>Final finding — Weighted category calculation</h2>
      <div id="resultBody" className="muted">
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
          <>
            <p style={{ margin: '16px 0 4px' }}>Applicable category</p>
            <div className="big">{category}</div>
            <p>
              <span className="pill">
                Category factor {categoryFactor.toFixed(2)}
              </span>
            </p>
            <p className="muted">{CATEGORY_DESCRIPTIONS[category]}</p>
            <p className="small">
              Only one category factor applies. Do not combine or cumulatively
              apply category factors.
            </p>
          </>
        )}

        <h3>Scoring summary</h3>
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
                <td>{value === null ? '—' : (value * WEIGHTS[key]).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="actions">
        <button className="btn green" type="button" onClick={onPrint}>
          Print / Save as PDF
        </button>
        <button className="btn secondary" type="button" onClick={onDownloadJson}>
          Download assessment data (JSON)
        </button>
        <button className="btn secondary" type="button" onClick={onDownloadCsv}>
          Download score summary (CSV)
        </button>
        <button className="btn secondary" type="button" onClick={onReset}>
          Clear form
        </button>
      </div>
    </div>
  );
}
