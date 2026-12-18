const LABOR_OPTIONS = [
  { value: '1', label: 'Normal labor availability' },
  { value: '2', label: 'Moderate labor limitation' },
  { value: '3', label: 'High labor competition area' },
  { value: '4', label: 'Remote / labor shortage area' },
];

export function LaborFormSection({ form, onFieldChange }) {
  return (
    <section id="labor" className="card">
      <div className="card-header">
        <div className="card-title-row">
          <span className="card-num">5</span>
          <div>
            <h2>Labor availability and market condition</h2>
            <p className="card-subtitle">
              Local workforce supply, competition, and mobilization
            </p>
          </div>
        </div>
        <div className="card-badges">
          <span className="chip weight">Weight: 20%</span>
          <span className="chip score-ok">Score: {form.laborScore} / 4</span>
        </div>
      </div>

      <label>Select labor classification / score</label>
      <div className="score-cards" role="radiogroup" aria-label="Labor score">
        {LABOR_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={form.laborScore === opt.value}
            className={`score-option ${form.laborScore === opt.value ? 'active' : ''}`}
            onClick={() => onFieldChange('laborScore', opt.value)}
          >
            <span className="score-option-num">Score {opt.value}</span>
            <span className="score-option-label">{opt.label}</span>
          </button>
        ))}
      </div>

      <div className="grid">
        <div className="field">
          <label htmlFor="laborScore">Classification / score</label>
          <select
            id="laborScore"
            value={form.laborScore}
            onChange={(e) => onFieldChange('laborScore', e.target.value)}
          >
            <option value="1">1 — Normal labor availability</option>
            <option value="2">2 — Moderate labor limitation</option>
            <option value="3">3 — High labor competition area</option>
            <option value="4">4 — Remote / labor shortage area</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="laborRemark">Supporting remark</label>
          <input
            id="laborRemark"
            value={form.laborRemark}
            onChange={(e) => onFieldChange('laborRemark', e.target.value)}
          />
        </div>
      </div>

      <div style={{ marginTop: '12px' }}>
        <label htmlFor="laborNote">
          Labor availability and market assessment
        </label>
        <textarea
          id="laborNote"
          value={form.laborNote}
          onChange={(e) => onFieldChange('laborNote', e.target.value)}
          placeholder="Describe local skilled/semi-skilled/daily labor, wage conditions, competing projects, mobilization, accommodation and catering needs."
        />
      </div>
    </section>
  );
}
