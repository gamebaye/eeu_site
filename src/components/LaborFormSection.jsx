export function LaborFormSection({ form, onFieldChange }) {
  return (
    <section id="labor">
      <h2>
        Form 5 — Labor availability and market condition{' '}
        <span className="muted">Weight: 20%</span>
      </h2>
      <label htmlFor="laborNote">Labor availability and market assessment</label>
      <textarea
        id="laborNote"
        value={form.laborNote}
        onChange={(e) => onFieldChange('laborNote', e.target.value)}
        placeholder="Describe local skilled/semi-skilled/daily labor, wage conditions, competing projects, mobilization, accommodation and catering needs."
      />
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
    </section>
  );
}
