export function RoadFormSection({ form, onFieldChange }) {
  return (
    <section id="road">
      <h2>
        Form 2 — Road and accessibility condition{' '}
        <span className="muted">Weight: 25%</span>
      </h2>
      <label htmlFor="roadNote">Assessment and evidence</label>
      <textarea
        id="roadNote"
        value={form.roadNote}
        onChange={(e) => onFieldChange('roadNote', e.target.value)}
        placeholder="Describe road surface, rainy/dry-season access, construction vehicle access, delays and special mobilization."
      />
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
      <p className="hint">
        Score 1: accessible by normal construction vehicles in dry and rainy
        seasons. Score 4: frequently inaccessible or unreliable, requiring
        alternative access or special mobilization.
      </p>
    </section>
  );
}
