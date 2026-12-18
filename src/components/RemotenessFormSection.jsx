export function RemotenessFormSection({
  form,
  remoteScore,
  routeStatus,
  onFieldChange,
  onGetRoadDistance,
}) {
  return (
    <section id="remote">
      <h2>
        Form 6 — Site location and remoteness{' '}
        <span className="muted">Weight: 10%</span>
      </h2>
      <div className="grid">
        <div className="field">
          <label htmlFor="officeKm">
            Practical road travel distance from EEU Regional Office to site (km)
          </label>
          <input
            id="officeKm"
            type="number"
            min="0"
            step="any"
            value={form.officeKm}
            onChange={(e) => onFieldChange('officeKm', e.target.value)}
            placeholder="Automatically retrieved using road routing"
          />
        </div>
        <div className="field">
          <label htmlFor="remoteScore">Remoteness score</label>
          <input
            id="remoteScore"
            value={remoteScore !== null ? `${remoteScore} / 4` : ''}
            readOnly
            placeholder="Automatic from distance"
          />
        </div>
      </div>
      <p className="hint">
        Score 1: 0–50 km; 2: &gt;50–100 km; 3: &gt;100–200 km; 4: &gt;200 km.
        Use practical travel distance, not straight-line distance. Avoid
        duplicating transport costs already covered by another model.
      </p>
      <div className="actions">
        <button
          className="btn green"
          type="button"
          onClick={() => onGetRoadDistance()}
        >
          Calculate practical road distance from Regional Office GPS
        </button>
        <span id="routeStatus" className="small">
          {routeStatus}
        </span>
      </div>
      <label htmlFor="remoteNote">Remoteness remarks / evidence</label>
      <textarea
        id="remoteNote"
        value={form.remoteNote}
        onChange={(e) => onFieldChange('remoteNote', e.target.value)}
        placeholder="Regional office route, travel time, supervision, accommodation, fuel, communication and support availability."
      />
    </section>
  );
}
