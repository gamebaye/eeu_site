import { hasAnyFilled } from '../utils/assessment';

export function RemotenessFormSection({
  form,
  remoteScore,
  routeStatus,
  onFieldChange,
  onGetRoadDistance,
}) {
  const hasRemoteInput = hasAnyFilled(form.officeKm, form.remoteNote);

  return (
    <section
      id="remote"
      className={`card ${hasRemoteInput ? '' : 'print-empty'}`}
    >
      <div className="card-header">
        <div className="card-title-row">
          <span className="card-num">6</span>
          <div>
            <h2>Site location and remoteness</h2>
            <p className="card-subtitle">
              Practical road travel distance from EEU Regional Office
            </p>
          </div>
        </div>
        <div className="card-badges">
          <span className="chip weight">Weight: 10%</span>
          <span className={`chip ${remoteScore !== null ? 'score-ok' : ''}`}>
            {remoteScore !== null ? `Score: ${remoteScore} / 4` : 'Pending'}
          </span>
        </div>
      </div>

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

      <p className="hint">
        Score 1: 0–50 km; 2: &gt;50–100 km; 3: &gt;100–200 km; 4: &gt;200 km.
        Use practical travel distance, not straight-line distance. Avoid
        duplicating transport costs already covered by another model.
      </p>

      <div style={{ marginTop: '12px' }}>
        <label htmlFor="remoteNote">Remoteness remarks / evidence</label>
        <textarea
          id="remoteNote"
          value={form.remoteNote}
          onChange={(e) => onFieldChange('remoteNote', e.target.value)}
          placeholder="Regional office route, travel time, supervision, accommodation, fuel, communication and support availability."
        />
      </div>
    </section>
  );
}
