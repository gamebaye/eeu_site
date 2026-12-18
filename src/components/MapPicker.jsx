import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { parseFinite } from '../utils/assessment';

export const MAP_TARGETS = [
  {
    key: 'office',
    label: 'Regional Office',
    short: 'O',
    color: '#2563eb',
    latField: 'olat',
    lonField: 'olon',
  },
  {
    key: 'center',
    label: 'Site Center',
    short: 'C',
    color: '#2f7a38',
    latField: 'clat',
    lonField: 'clon',
  },
  {
    key: 'tapping',
    label: 'MV Tapping Point',
    short: 'T',
    color: '#d97a1e',
    latField: 'tlat',
    lonField: 'tlon',
  },
  {
    key: 'deadend',
    label: 'MV Dead-End',
    short: 'D',
    color: '#b33025',
    latField: 'dlat',
    lonField: 'dlon',
  },
];

const DEFAULT_CENTER = [9.03, 38.74]; // Ethiopia default center

function createPinIcon(short, color, isActive) {
  return L.divIcon({
    className: 'eeu-map-pin-wrap',
    html: `<div class="eeu-map-pin ${isActive ? 'active' : ''}" style="background:${color}"><span>${short}</span></div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    popupAnchor: [0, -28],
  });
}

export function MapPicker({
  form,
  activeTarget,
  onChangeTarget,
  onSelectLocation,
  onClose,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layersRef = useRef({ osm: null, satellite: null });
  const markersRef = useRef({});
  const linesRef = useRef({ mv: null, office: null });

  const activeTargetRef = useRef(activeTarget);
  const onSelectRef = useRef(onSelectLocation);
  activeTargetRef.current = activeTarget;
  onSelectRef.current = onSelectLocation;

  const [baseLayer, setBaseLayer] = useState('osm');
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [searchError, setSearchError] = useState('');

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return undefined;

    const coords = MAP_TARGETS.map((t) => [
      parseFinite(form[t.latField]),
      parseFinite(form[t.lonField]),
    ]).filter(([la, lo]) => la !== null && lo !== null);

    const initialTarget = MAP_TARGETS.find((t) => t.key === activeTargetRef.current);
    const tLat = initialTarget ? parseFinite(form[initialTarget.latField]) : null;
    const tLon = initialTarget ? parseFinite(form[initialTarget.lonField]) : null;

    const startCenter =
      tLat !== null && tLon !== null
        ? [tLat, tLon]
        : coords.length > 0
          ? coords[0]
          : DEFAULT_CENTER;
    const startZoom = tLat !== null || coords.length > 0 ? 14 : 6;

    const map = L.map(containerRef.current, {
      center: startCenter,
      zoom: startZoom,
    });

    const osmLayer = L.tileLayer(
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors',
      }
    );

    const satLayer = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 19,
        attribution: 'Tiles &copy; Esri',
      }
    );

    osmLayer.addTo(map);
    layersRef.current = { osm: osmLayer, satellite: satLayer };
    mapRef.current = map;

    if (coords.length >= 2 && tLat === null) {
      map.fitBounds(coords, { padding: [36, 36], maxZoom: 15 });
    }

    map.on('click', (e) => {
      const latStr = e.latlng.lat.toFixed(7);
      const lonStr = e.latlng.lng.toFixed(7);
      onSelectRef.current(activeTargetRef.current, latStr, lonStr);
    });

    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current = {};
      linesRef.current = { mv: null, office: null };
    };
  }, []);

  // Switch Street / Satellite tiles
  useEffect(() => {
    const map = mapRef.current;
    const { osm, satellite } = layersRef.current;
    if (!map || !osm || !satellite) return;
    if (baseLayer === 'satellite') {
      if (map.hasLayer(osm)) map.removeLayer(osm);
      if (!map.hasLayer(satellite)) satellite.addTo(map);
    } else {
      if (map.hasLayer(satellite)) map.removeLayer(satellite);
      if (!map.hasLayer(osm)) osm.addTo(map);
    }
  }, [baseLayer]);

  // Sync markers and connecting lines whenever coordinates or activeTarget change
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    MAP_TARGETS.forEach((target) => {
      const lat = parseFinite(form[target.latField]);
      const lon = parseFinite(form[target.lonField]);
      const existing = markersRef.current[target.key];

      if (lat === null || lon === null) {
        if (existing) {
          map.removeLayer(existing);
          delete markersRef.current[target.key];
        }
        return;
      }

      const isActive = target.key === activeTarget;
      const icon = createPinIcon(target.short, target.color, isActive);

      if (existing) {
        existing.setLatLng([lat, lon]);
        existing.setIcon(icon);
      } else {
        const marker = L.marker([lat, lon], {
          icon,
          draggable: true,
        }).addTo(map);

        marker.bindTooltip(target.label, {
          direction: 'top',
          offset: [0, -26],
        });

        marker.on('dragend', () => {
          const pos = marker.getLatLng();
          onSelectRef.current(
            target.key,
            pos.lat.toFixed(7),
            pos.lng.toFixed(7)
          );
        });

        marker.on('click', () => {
          onChangeTarget(target.key);
        });

        markersRef.current[target.key] = marker;
      }
    });

    // Update MV line polyline (tapping -> dead-end)
    const tLat = parseFinite(form.tlat);
    const tLon = parseFinite(form.tlon);
    const dLat = parseFinite(form.dlat);
    const dLon = parseFinite(form.dlon);

    if (tLat !== null && tLon !== null && dLat !== null && dLon !== null) {
      const pts = [
        [tLat, tLon],
        [dLat, dLon],
      ];
      if (linesRef.current.mv) {
        linesRef.current.mv.setLatLngs(pts);
      } else {
        linesRef.current.mv = L.polyline(pts, {
          color: '#d97a1e',
          weight: 3,
          dashArray: '7, 6',
        }).addTo(map);
      }
    } else if (linesRef.current.mv) {
      map.removeLayer(linesRef.current.mv);
      linesRef.current.mv = null;
    }

    // Update Regional Office -> Site Center reference line
    const oLat = parseFinite(form.olat);
    const oLon = parseFinite(form.olon);
    const cLat = parseFinite(form.clat);
    const cLon = parseFinite(form.clon);

    if (oLat !== null && oLon !== null && cLat !== null && cLon !== null) {
      const pts = [
        [oLat, oLon],
        [cLat, cLon],
      ];
      if (linesRef.current.office) {
        linesRef.current.office.setLatLngs(pts);
      } else {
        linesRef.current.office = L.polyline(pts, {
          color: '#2563eb',
          weight: 2,
          opacity: 0.55,
          dashArray: '3, 6',
        }).addTo(map);
      }
    } else if (linesRef.current.office) {
      map.removeLayer(linesRef.current.office);
      linesRef.current.office = null;
    }
  }, [
    form.olat,
    form.olon,
    form.clat,
    form.clon,
    form.tlat,
    form.tlon,
    form.dlat,
    form.dlon,
    activeTarget,
    onChangeTarget,
  ]);

  function handleFitAllPins() {
    const map = mapRef.current;
    if (!map) return;
    const coords = MAP_TARGETS.map((t) => [
      parseFinite(form[t.latField]),
      parseFinite(form[t.lonField]),
    ]).filter(([la, lo]) => la !== null && lo !== null);

    if (coords.length === 0) {
      map.setView(DEFAULT_CENTER, 6);
    } else if (coords.length === 1) {
      map.setView(coords[0], 15);
    } else {
      map.fitBounds(coords, { padding: [36, 36], maxZoom: 16 });
    }
  }

  function handleCenterMyLocation() {
    if (!navigator.geolocation || !mapRef.current) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        mapRef.current?.setView(
          [pos.coords.latitude, pos.coords.longitude],
          15
        );
      },
      (err) => alert(`Could not get current GPS: ${err.message}`),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function handleSearch(e) {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setSearchError('');
    setSearchResults([]);

    // Allow direct "lat, lon" input
    const coordMatch = q.match(
      /^(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)$/
    );
    if (coordMatch) {
      const lat = parseFloat(coordMatch[1]);
      const lon = parseFloat(coordMatch[2]);
      if (lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
        mapRef.current?.setView([lat, lon], 15);
        return;
      }
    }

    setSearching(true);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(q)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Place search failed (${res.status})`);
      const list = await res.json();
      if (!list.length) {
        setSearchError('No matching places found.');
      } else {
        setSearchResults(list);
      }
    } catch (err) {
      setSearchError(err.message);
    } finally {
      setSearching(false);
    }
  }

  const activeMeta = MAP_TARGETS.find((t) => t.key === activeTarget);

  return (
    <div className="subpanel map-picker-panel">
      <div className="map-picker-header">
        <div>
          <h3 style={{ margin: 0 }}>Interactive Map GPS Selector</h3>
          <p className="small" style={{ margin: '2px 0 0' }}>
            Select a target pin below, then click anywhere on the map (or drag
            an existing pin) to set coordinates.
          </p>
        </div>
        <button type="button" className="btn ghost sm" onClick={onClose}>
          Close Map
        </button>
      </div>

      <div className="map-target-bar" role="tablist" aria-label="Pin target">
        {MAP_TARGETS.map((target) => {
          const isSet =
            parseFinite(form[target.latField]) !== null &&
            parseFinite(form[target.lonField]) !== null;
          const isActive = target.key === activeTarget;
          return (
            <button
              key={target.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`map-target-btn ${isActive ? 'active' : ''}`}
              onClick={() => onChangeTarget(target.key)}
            >
              <span
                className="map-target-dot"
                style={{ backgroundColor: target.color }}
              >
                {target.short}
              </span>
              <span>{target.label}</span>
              {isSet && <span className="map-target-check">✓</span>}
            </button>
          );
        })}
      </div>

      <div className="map-controls-row">
        <form onSubmit={handleSearch} className="map-search-form">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search town/place or paste lat, lon…"
            aria-label="Search map location"
          />
          <button
            type="submit"
            className="btn secondary sm"
            disabled={searching}
          >
            {searching ? 'Finding…' : 'Find'}
          </button>
        </form>

        <div className="map-layer-controls">
          <button
            type="button"
            className={`btn sm ${baseLayer === 'osm' ? '' : 'ghost'}`}
            onClick={() => setBaseLayer('osm')}
          >
            Street
          </button>
          <button
            type="button"
            className={`btn sm ${baseLayer === 'satellite' ? '' : 'ghost'}`}
            onClick={() => setBaseLayer('satellite')}
          >
            Satellite
          </button>
          <button
            type="button"
            className="btn ghost sm"
            onClick={handleFitAllPins}
          >
            Fit Pins
          </button>
          <button
            type="button"
            className="btn ghost sm"
            onClick={handleCenterMyLocation}
          >
            My Location
          </button>
        </div>
      </div>

      {searchError && (
        <div className="small" style={{ color: '#b33025', marginBottom: '6px' }}>
          {searchError}
        </div>
      )}

      {searchResults.length > 0 && (
        <div className="map-search-results">
          {searchResults.map((r) => (
            <button
              key={r.place_id}
              type="button"
              className="map-search-item"
              onClick={() => {
                mapRef.current?.setView(
                  [parseFloat(r.lat), parseFloat(r.lon)],
                  14
                );
                setSearchResults([]);
              }}
            >
              {r.display_name}
            </button>
          ))}
        </div>
      )}

      <div className="map-active-hint">
        Active pin: <b>{activeMeta?.label}</b> — click on the map to place it
        {parseFinite(form[activeMeta?.latField]) !== null &&
          ` (${form[activeMeta.latField]}, ${form[activeMeta.lonField]})`}
      </div>

      <div ref={containerRef} className="map-canvas" />
    </div>
  );
}
