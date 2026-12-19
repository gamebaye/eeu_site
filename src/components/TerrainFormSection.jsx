import { TERRAIN_BANDS, hasAnyFilled, parseFinite } from '../utils/assessment';

export function TerrainFormSection({
  form,
  segmentData,
  gpsDistanceText,
  terrainScore,
  onFieldChange,
  onDistanceChange,
  onGetElevations,
  onCalcSlope,
}) {
  const slopeVal = parseFinite(form.slope);
  const terrainClassText =
    slopeVal !== null && terrainScore !== null
      ? `Calculated average slope ${slopeVal.toFixed(2)}%${
          segmentData.length
            ? ` (averaged across ${segmentData.length} × 100 m segments)`
            : ''
        } — score ${terrainScore}: ${TERRAIN_BANDS[terrainScore]}`
      : 'Slope bands: 1 = 0–5%; 2 = greater than 5–15%; 3 = greater than 15–30%; 4 = greater than 30%.';

  const hasTerrainInput = hasAnyFilled(
    form.distance,
    form.diff,
    form.slope,
    form.terrainNote
  );

  return (
    <section
      id="terrain"
      className={`card ${hasTerrainInput ? '' : 'print-empty'}`}
    >
      <div className="card-header">
        <div className="card-title-row">
          <span className="card-num">3</span>
          <div>
            <h2>Topography</h2>
            <p className="card-subtitle">
              100 m segment elevation profile and average slope calculation
            </p>
          </div>
        </div>
        <div className="card-badges">
          <span className="chip weight">Weight: 25%</span>
          <span className={`chip ${terrainScore !== null ? 'score-ok' : ''}`}>
            {terrainScore !== null ? `Score: ${terrainScore} / 4` : 'Pending'}
          </span>
        </div>
      </div>

      <div className="grid three">
        <div className="field">
          <label htmlFor="distance">
            Horizontal distance, tapping to dead-end (m)
          </label>
          <input
            id="distance"
            type="number"
            min="0"
            step="any"
            value={form.distance}
            onChange={(e) => onDistanceChange(e.target.value)}
            placeholder="Auto from GPS; editable for surveyed route"
          />
        </div>
        <div className="field">
          <label htmlFor="diff">
            Average elevation difference per 100 m (m)
          </label>
          <input
            id="diff"
            type="number"
            step="any"
            value={form.diff}
            onChange={(e) => onFieldChange('diff', e.target.value)}
            placeholder="Average |ΔE| across 100 m segments"
          />
        </div>
        <div className="field">
          <label htmlFor="slope">Average slope (%)</label>
          <input
            id="slope"
            value={form.slope}
            readOnly
            placeholder="Automatic"
          />
        </div>
      </div>

      <div className="actions">
        <button
          className="btn secondary"
          type="button"
          onClick={onGetElevations}
        >
          Refresh 100 m elevations from GPS
        </button>
        <button className="btn ghost" type="button" onClick={onCalcSlope}>
          Recalculate topography
        </button>
      </div>

      <div className="subpanel">
        {gpsDistanceText && (
          <div id="gpsDistance" className="small" style={{ marginBottom: '4px' }}>
            {gpsDistanceText}
          </div>
        )}
        <div id="terrainClass" className="muted" style={{ fontWeight: 600 }}>
          {terrainClassText}
        </div>
        <p className="hint">
          The tool divides the line from the tapping point to the dead-end into
          100 m segments (e.g., 1,000 m = 10 segments), retrieves the lower and
          upper elevation of each 100 m interval, and averages the segment
          slopes.
        </p>
      </div>

      {segmentData.length > 0 && (
        <div id="segmentWrap" className="subpanel">
          <h3>100 m Segment Elevation &amp; Slope Breakdown</h3>
          <div className="table-scroll">
            <table id="segmentTable">
              <thead>
                <tr>
                  <th>Segment</th>
                  <th>From–To (m)</th>
                  <th>Start Elev. (m)</th>
                  <th>End Elev. (m)</th>
                  <th>|ΔE| (m)</th>
                  <th>Seg. Slope (%)</th>
                </tr>
              </thead>
              <tbody>
                {segmentData.map((s) => (
                  <tr key={s.index}>
                    <td>{s.index}</td>
                    <td>
                      {s.from.toFixed(0)}–{s.to.toFixed(0)}
                    </td>
                    <td>{s.e1.toFixed(1)}</td>
                    <td>{s.e2.toFixed(1)}</td>
                    <td>{s.delta.toFixed(2)}</td>
                    <td>{s.slope.toFixed(2)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div style={{ marginTop: '12px' }}>
        <label htmlFor="terrainNote">Topography remarks</label>
        <textarea
          id="terrainNote"
          value={form.terrainNote}
          onChange={(e) => onFieldChange('terrainNote', e.target.value)}
          placeholder="Describe terrain, pole erection, material handling, crew movement and conductor stringing constraints."
        />
      </div>
    </section>
  );
}
