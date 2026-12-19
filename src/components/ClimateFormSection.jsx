import { hasAnyFilled } from '../utils/assessment';

export function ClimateFormSection({
  form,
  climateScore,
  onFieldChange,
  onCalcThi,
}) {
  const hasClimateInput = hasAnyFilled(
    form.temp,
    form.rh,
    form.thi,
    form.climateNote
  );

  return (
    <section
      id="climate"
      className={`card ${hasClimateInput ? '' : 'print-empty'}`}
    >
      <div className="card-header">
        <div className="card-title-row">
          <span className="card-num">4</span>
          <div>
            <h2>Climate condition</h2>
            <p className="card-subtitle">
              Temperature-Humidity Index (THI) heat stress evaluation
            </p>
          </div>
        </div>
        <div className="card-badges">
          <span className="chip weight">Weight: 20%</span>
          <span className={`chip ${climateScore !== null ? 'score-ok' : ''}`}>
            {climateScore !== null ? `Score: ${climateScore} / 4` : 'Pending'}
          </span>
        </div>
      </div>

      <div className="grid three">
        <div className="field">
          <label htmlFor="temp">Temperature (°C)</label>
          <input
            id="temp"
            type="number"
            step="any"
            value={form.temp}
            onChange={(e) => onFieldChange('temp', e.target.value)}
            placeholder="e.g. 39"
          />
        </div>
        <div className="field">
          <label htmlFor="rh">Relative humidity (%)</label>
          <input
            id="rh"
            type="number"
            min="0"
            max="100"
            step="any"
            value={form.rh}
            onChange={(e) => onFieldChange('rh', e.target.value)}
            placeholder="e.g. 21"
          />
        </div>
        <div className="field">
          <label htmlFor="thi">Temperature-Humidity Index (THI)</label>
          <input
            id="thi"
            value={form.thi}
            readOnly
            placeholder="Calculated THI"
          />
        </div>
      </div>

      <div className="actions">
        <button className="btn secondary" type="button" onClick={onCalcThi}>
          Calculate THI and score
        </button>
      </div>

      <p className="hint">
        Automatic current weather is fetched for the site-center GPS from
        Open-Meteo; use an approved meteorological source or site measurement
        where required. Workbook formula: THI = T − (0.55 − 0.0055 × RH) × (T −
        14.5). Score 1: THI &lt; 21; 2: 21–&lt;26; 3: 26–&lt;28; 4: THI ≥ 28.
      </p>

      <div style={{ marginTop: '12px' }}>
        <label htmlFor="climateNote">Climate data source / remarks</label>
        <textarea
          id="climateNote"
          value={form.climateNote}
          onChange={(e) => onFieldChange('climateNote', e.target.value)}
          placeholder="Meteorological station, observation period, date/time or approved regional climate data source."
        />
      </div>
    </section>
  );
}
