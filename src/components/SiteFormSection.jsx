import { useRef, useState } from 'react';
import { MapPicker } from './MapPicker';
import { hasAnyFilled } from '../utils/assessment';

export function SiteFormSection({
  form,
  onFieldChange,
  onGpsCapture,
  onMapSelect,
  onGetElevations,
  onGetWeather,
  onCenterCoordsBlur,
  onLineCoordsBlur,
  onElevationChange,
  elevStatus,
  weatherStatus,
}) {
  const [mapOpen, setMapOpen] = useState(false);
  const [mapTarget, setMapTarget] = useState('center');
  const mapWrapRef = useRef(null);

  function openMapFor(targetKey) {
    setMapTarget(targetKey);
    setMapOpen(true);
    requestAnimationFrame(() => {
      mapWrapRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    });
  }

  const hasIdentity = hasAnyFilled(
    form.project,
    form.region,
    form.zone,
    form.woreda,
    form.town,
    form.office,
    form.olat,
    form.olon,
    form.mvKm,
    form.lvKm,
    form.date,
    form.urban === 'yes' ? 'yes' : ''
  );
  const hasCenterGps = hasAnyFilled(form.clat, form.clon);
  const hasLineGps = hasAnyFilled(
    form.tlat,
    form.tlon,
    form.dlat,
    form.dlon,
    form.telev,
    form.delev
  );
  const hasAnySiteField = hasIdentity || hasCenterGps || hasLineGps;

  return (
    <section id="site" className={`card ${hasAnySiteField ? '' : 'print-empty'}`}>
      <div className="card-header">
        <div className="card-title-row">
          <span className="card-num">1</span>
          <div>
            <h2>Site identification and GPS</h2>
            <p className="card-subtitle">
              Project metadata, Regional Office location, site center &amp; MV
              line endpoints
            </p>
          </div>
        </div>
        <div className="card-badges">
          {form.urban === 'yes' && (
            <span className="chip urban">Urban Override</span>
          )}
        </div>
      </div>

      <div className={`grid three ${hasIdentity ? '' : 'print-empty'}`}>
        <div className="field">
          <label htmlFor="project">Project / work segment</label>
          <input
            id="project"
            value={form.project}
            onChange={(e) => onFieldChange('project', e.target.value)}
            placeholder="Project or work segment name"
          />
        </div>
        <div className="field">
          <label htmlFor="region">Region</label>
          <input
            id="region"
            value={form.region}
            onChange={(e) => onFieldChange('region', e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="zone">Zone</label>
          <input
            id="zone"
            value={form.zone}
            onChange={(e) => onFieldChange('zone', e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="woreda">Woreda</label>
          <input
            id="woreda"
            value={form.woreda}
            onChange={(e) => onFieldChange('woreda', e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="town">Town</label>
          <input
            id="town"
            value={form.town}
            onChange={(e) => onFieldChange('town', e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="office">EEU Nearby Regional / Coordination Office</label>
          <input
            id="office"
            value={form.office}
            onChange={(e) => onFieldChange('office', e.target.value)}
            placeholder="e.g. EEU Hawassa Regional Office"
          />
        </div>
        <div className="field">
          <label htmlFor="olat">Regional / Coordination Office latitude</label>
          <input
            id="olat"
            type="number"
            step="any"
            value={form.olat}
            onChange={(e) => onFieldChange('olat', e.target.value)}
            placeholder="Enter office GPS latitude"
          />
        </div>
        <div className="field">
          <label htmlFor="olon">Regional / Coordination Office longitude</label>
          <input
            id="olon"
            type="number"
            step="any"
            value={form.olon}
            onChange={(e) => onFieldChange('olon', e.target.value)}
            placeholder="Enter office GPS longitude"
          />
        </div>
        <div className="field">
          <label>
            Capture Regional Office GPS (when physically at office)
          </label>
          <div className="gpsrow" style={{ flexWrap: 'wrap' }}>
            <button
              className="btn secondary sm"
              type="button"
              onClick={() => onGpsCapture('olat', 'olon')}
            >
              Get Current GPS
            </button>
            <button
              className="btn ghost sm"
              type="button"
              onClick={() => openMapFor('office')}
            >
              Select on Map
            </button>
          </div>
        </div>
        <div className="field">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: '8px',
            }}
          >
            <div className="field">
              <label htmlFor="mvKm">MV Km</label>
              <input
                id="mvKm"
                type="number"
                min="0"
                step="any"
                value={form.mvKm}
                onChange={(e) => onFieldChange('mvKm', e.target.value)}
                placeholder="km"
              />
            </div>
            <div className="field">
              <label htmlFor="lvKm">LV Km</label>
              <input
                id="lvKm"
                type="number"
                min="0"
                step="any"
                value={form.lvKm}
                onChange={(e) => onFieldChange('lvKm', e.target.value)}
                placeholder="km"
              />
            </div>
          </div>
        </div>
        <div className="field">
          <label htmlFor="urban">
            Within Addis Ababa or Sheger City Administration?
          </label>
          <select
            id="urban"
            value={form.urban}
            onChange={(e) => onFieldChange('urban', e.target.value)}
          >
            <option value="no">No</option>
            <option value="yes">Yes</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="date">Assessment date</label>
          <input
            id="date"
            type="date"
            value={form.date}
            onChange={(e) => onFieldChange('date', e.target.value)}
          />
        </div>
      </div>

      <div className={`subpanel ${hasCenterGps ? '' : 'print-empty'}`}>
        <h3>Center of site GPS position</h3>
        <div className="grid">
          <div className="field">
            <label htmlFor="clat">Center latitude</label>
            <input
              id="clat"
              type="number"
              step="any"
              value={form.clat}
              onChange={(e) => onFieldChange('clat', e.target.value)}
              onBlur={onCenterCoordsBlur}
              placeholder="Latitude"
            />
          </div>
          <div className="field">
            <label htmlFor="clon">Center longitude</label>
            <input
              id="clon"
              type="number"
              step="any"
              value={form.clon}
              onChange={(e) => onFieldChange('clon', e.target.value)}
              onBlur={onCenterCoordsBlur}
              placeholder="Longitude"
            />
          </div>
        </div>

        <div className="actions">
          <button
            className="btn secondary"
            type="button"
            onClick={() => onGpsCapture('clat', 'clon')}
          >
            Get Current GPS
          </button>
          <button
            className="btn ghost"
            type="button"
            onClick={() => {
              if (mapOpen && mapTarget === 'center') {
                setMapOpen(false);
              } else {
                openMapFor('center');
              }
            }}
          >
            {mapOpen && mapTarget === 'center' ? 'Hide Map' : 'Select on Map'}
          </button>
          <button
            className="btn green"
            type="button"
            onClick={() => onGetWeather()}
          >
            Get current temperature &amp; humidity from site GPS
          </button>
        </div>
        <div id="weatherStatus" className="small" style={{ marginTop: '6px' }}>
          {weatherStatus}
        </div>

        <div ref={mapWrapRef} style={{ marginTop: mapOpen ? '14px' : 0 }}>
          {mapOpen && (
            <MapPicker
              form={form}
              activeTarget={mapTarget}
              onChangeTarget={setMapTarget}
              onSelectLocation={onMapSelect}
              onClose={() => setMapOpen(false)}
            />
          )}
        </div>
      </div>

      <div className={`subpanel ${hasLineGps ? '' : 'print-empty'}`}>
        <h3>MV line reference positions &amp; elevations</h3>
        <div className="grid">
          <div className="field">
            <label htmlFor="tlat">MV tapping point latitude</label>
            <input
              id="tlat"
              type="number"
              step="any"
              value={form.tlat}
              onChange={(e) => onFieldChange('tlat', e.target.value)}
              onBlur={onLineCoordsBlur}
              placeholder="Latitude"
            />
          </div>
          <div className="field">
            <label htmlFor="tlon">MV tapping point longitude</label>
            <input
              id="tlon"
              type="number"
              step="any"
              value={form.tlon}
              onChange={(e) => onFieldChange('tlon', e.target.value)}
              onBlur={onLineCoordsBlur}
              placeholder="Longitude"
            />
          </div>
        </div>
        <div className="actions" style={{ marginTop: '8px', marginBottom: '12px' }}>
          <button
            className="btn secondary sm"
            type="button"
            onClick={() => onGpsCapture('tlat', 'tlon')}
          >
            Get Current GPS (Tapping)
          </button>
          <button
            className="btn ghost sm"
            type="button"
            onClick={() => openMapFor('tapping')}
          >
            Select on Map
          </button>
        </div>

        <div className="grid">
          <div className="field">
            <label htmlFor="dlat">MV dead-end latitude</label>
            <input
              id="dlat"
              type="number"
              step="any"
              value={form.dlat}
              onChange={(e) => onFieldChange('dlat', e.target.value)}
              onBlur={onLineCoordsBlur}
              placeholder="Latitude"
            />
          </div>
          <div className="field">
            <label htmlFor="dlon">MV dead-end longitude</label>
            <input
              id="dlon"
              type="number"
              step="any"
              value={form.dlon}
              onChange={(e) => onFieldChange('dlon', e.target.value)}
              onBlur={onLineCoordsBlur}
              placeholder="Longitude"
            />
          </div>
        </div>
        <div className="actions" style={{ marginTop: '8px' }}>
          <button
            className="btn secondary sm"
            type="button"
            onClick={() => onGpsCapture('dlat', 'dlon')}
          >
            Get Current GPS (Dead-End)
          </button>
          <button
            className="btn ghost sm"
            type="button"
            onClick={() => openMapFor('deadend')}
          >
            Select on Map
          </button>
        </div>

        <div className="actions">
          <button
            className="btn secondary"
            type="button"
            onClick={onGetElevations}
          >
            Get online elevations
          </button>
          <span id="elevStatus" className="small">
            {elevStatus}
          </span>
        </div>

        <div className="grid" style={{ marginTop: '12px' }}>
          <div className="field">
            <label htmlFor="telev">Tapping point elevation (m)</label>
            <input
              id="telev"
              type="number"
              step="any"
              value={form.telev}
              onChange={(e) => onElevationChange('telev', e.target.value)}
              placeholder="Enter surveyed elevation if known"
            />
          </div>
          <div className="field">
            <label htmlFor="delev">Dead-end elevation (m)</label>
            <input
              id="delev"
              type="number"
              step="any"
              value={form.delev}
              onChange={(e) => onElevationChange('delev', e.target.value)}
              placeholder="Enter surveyed elevation if known"
            />
          </div>
        </div>
        <p className="hint">
          Online elevation is indicative terrain data. Prefer verified
          survey/GNSS elevations for official engineering assessment.
        </p>
      </div>
    </section>
  );
}
