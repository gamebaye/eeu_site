import { parseFinite } from '../utils/assessment';

export function KpiStrip({ form, summary }) {
  const { scores, total, category, categoryFactor } = summary;
  const completedCount = Object.values(scores).filter((v) => v !== null).length;
  const progressPct = Math.round((completedCount / 5) * 100);
  const slopeVal = parseFinite(form.slope);
  const kmVal = parseFinite(form.officeKm);

  return (
    <div className="kpi-strip" aria-label="Assessment key metrics">
      <div className="kpi-card highlight">
        <span className="kpi-label">Weighted Score</span>
        <span className="kpi-value">
          {total === null ? '—' : `${total.toFixed(2)} / 4.00`}
        </span>
        <span className="kpi-sub">
          {total === null
            ? 'Complete remaining inputs'
            : 'All 5 weighted factors scored'}
        </span>
      </div>

      <div className="kpi-card">
        <span className="kpi-label">Applicable Category</span>
        <span className="kpi-value orange">{category ?? 'Pending'}</span>
        <span className="kpi-sub">
          {categoryFactor !== null
            ? `Category factor: ${categoryFactor.toFixed(2)}`
            : 'Awaiting full factor score'}
        </span>
      </div>

      <div className="kpi-card">
        <span className="kpi-label">Completion Progress</span>
        <span className="kpi-value">{completedCount} / 5</span>
        <div className="progress-track" aria-hidden="true">
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
        <span className="kpi-sub">{progressPct}% of scoring factors ready</span>
      </div>

      <div className="kpi-card">
        <span className="kpi-label">Route &amp; Slope</span>
        <span className="kpi-value" style={{ fontSize: '18px' }}>
          {kmVal !== null ? `${kmVal.toFixed(1)} km` : '— km'} ·{' '}
          {slopeVal !== null ? `${slopeVal.toFixed(1)}%` : '—%'}
        </span>
        <span className="kpi-sub">Office travel distance · Avg MV slope</span>
      </div>
    </div>
  );
}
