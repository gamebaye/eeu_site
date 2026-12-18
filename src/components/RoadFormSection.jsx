const ROAD_OPTIONS = [
  { value: '1', label: 'All-season road' },
  { value: '2', label: 'Minor access limitation' },
  { value: '3', label: 'Seasonal road' },
  { value: '4', label: 'Very seasonal road' },
];

export function RoadFormSection({ form, onFieldChange }) {
  return (
    <section id="road" className="card">
      <div className="card-header">
        <div className="card-title-row">
          <span className="card-num">2</span>
          <div>
            <h2>Road and accessibility condition</h2>
            <p className="card-subtitle">
              Vehicle access across dry and rainy seasons
            </p>
          </div>
        </div>
        <div className="card-badges">
          <span className="chip weight">Weight: 25%</span>
          <span className="chip score-ok">Score: {form.roadScore} / 4</span>
        </div>
      </div>

      <label>Select road classification / score</label>
      <div className="score-cards" role="radiogroup" aria-label="Road score">
        {ROAD_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={form.roadScore === opt.value}
            className={`score-option ${form.roadScore === opt.value ? 'active' : ''}`}
            onClick={() => onFieldChange('roadScore', opt.value)}
          >
            <span className="score-option-num">Score {opt.value}</span>
            <span className="score-option-label">{opt.label}</span>
          </button>
        ))}
      </div>

      <div className="grid">
        <div className="field">
          <label htmlFor="roadScore">Road classification / score</label>
          <select
            id="roadScore"
            value={form.roadScore}
            onChange={(e) => onFieldChange('roadScore', e.target.value)}
          >
            <option value="1">1 — All-season road</option>
            <option value="2">2 — Minor access limitation</option>
            <option value="3">3 — Seasonal road</option>
            <option value="4">4 — Very seasonal road</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="roadRemark">Supporting reference / remark</label>
          <input
            id="roadRemark"
            value={form.roadRemark}
            onChange={(e) => onFieldChange('roadRemark', e.target.value)}
            placeholder="Photo, inspection date, route reference"
          />
        </div>
      </div>

      <div style={{ marginTop: '12px' }}>
        <label htmlFor="roadNote">Assessment and evidence</label>
        <textarea
          id="roadNote"
          value={form.roadNote}
          onChange={(e) => onFieldChange('roadNote', e.target.value)}
          placeholder="Describe road surface, rainy/dry-season access, construction vehicle access, delays and special mobilization."
        />
      </div>

      <p className="hint">
        Score 1: accessible by normal construction vehicles in dry and rainy
        seasons. Score 4: frequently inaccessible or unreliable, requiring
        alternative access or special mobilization.
      </p>
    </section>
  );
}
