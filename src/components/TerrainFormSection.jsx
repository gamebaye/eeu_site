import { TERRAIN_BANDS, parseFinite } from '../utils/assessment';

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

  return (
    <section id="terrain">
      <h2>
        Form 3 — Topography <span className="muted">Weight: 25%</span>
      </h2>
      <div className="grid three">
        <div className="field">
          <label htmlFor="distance">
            Horizontal distance, tapping point to dead-end (m)
          </label>
          <input
            id="distance"
            type="number"
            min="0"
            step="any"
            value={form.distance}
            onChange={(e) => onDistanceChange(e.target.value)}
            placeholder="Automatically calculated from GPS; editable for surveyed route length"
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
        <button className="btn secondary" type="button" onClick={onGetElevations}>
          Refresh 100 m elevations from GPS
        </button>
        <button className="btn secondary" type="button" onClick={onCalcSlope}>
          Recalculate topography
        </button>
      </div>
      <p className="hint">
        The tool divides the line from the tapping point to the dead-end into
        100 m segments (e.g., 1,000 m = 10 segments), retrieves the lower and
        upper elevation of each 100 m interval, and averages the segment slopes.
      </p>
      <div id="gpsDistance" className="small">
        {gpsDistanceText}
      </div>
      <div id="terrainClass" className="muted">
        {terrainClassText}
      </div>

      {segmentData.length > 0 && (
        <div id="segmentWrap" style={{ marginTop: '12px' }}>
          <h3>100 m Segment Elevation &amp; Slope Breakdown</h3>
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
      )}

      <label htmlFor="terrainNote">Topography remarks</label>
      <textarea
        id="terrainNote"
        value={form.terrainNote}
        onChange={(e) => onFieldChange('terrainNote', e.target.value)}
        placeholder="Describe terrain, pole erection, material handling, crew movement and conductor stringing constraints."
      />
    </section>
  );
}
