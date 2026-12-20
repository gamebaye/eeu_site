import { useEffect, useMemo, useRef, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { Topbar } from './components/Topbar';
import { KpiStrip } from './components/KpiStrip';
import { LiveSummaryRail } from './components/LiveSummaryRail';
import { EeuLogo } from './components/EeuLogo';
import { AuthPage } from './components/AuthPage';
import { PendingApprovalPage } from './components/PendingApprovalPage';
import { AdminPage } from './components/AdminPage';
import { SiteFormSection } from './components/SiteFormSection';
import { RoadFormSection } from './components/RoadFormSection';
import { TerrainFormSection } from './components/TerrainFormSection';
import { ClimateFormSection } from './components/ClimateFormSection';
import { LaborFormSection } from './components/LaborFormSection';
import { RemotenessFormSection } from './components/RemotenessFormSection';
import { ResultSection } from './components/ResultSection';
import { fetchSession, logoutSession, submitAssessment } from './utils/api';
import {
  INITIAL_STATUS,
  calculateThiValue,
  computeAssessmentSummary,
  computeMvKmFromDistance,
  createInitialFormState,
  haversineMeters,
  parseFinite,
} from './utils/assessment';

export default function App() {
  const [route, setRoute] = useState(() =>
    window.location.pathname.startsWith('/admin') ? '/admin' : '/'
  );
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [auth, setAuth] = useState({
    authenticated: false,
    kind: null,
    user: null,
    admin: null,
    adminConfigured: true,
  });

  const [form, setForm] = useState(() => createInitialFormState());
  const [segmentData, setSegmentData] = useState([]);
  const [gpsDistanceText, setGpsDistanceText] = useState('');
  const [elevStatus, setElevStatus] = useState(INITIAL_STATUS.elev);
  const [weatherStatus, setWeatherStatus] = useState(INITIAL_STATUS.weather);
  const [routeStatus, setRouteStatus] = useState(INITIAL_STATUS.route);
  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState({ success: '', error: '' });
  const [loadedContext, setLoadedContext] = useState(null);

  const distanceAutoRef = useRef(true);
  const lastWeatherKeyRef = useRef('');
  const lastLineKeyRef = useRef('');

  useEffect(() => {
    const onPopState = () => {
      setRoute(window.location.pathname.startsWith('/admin') ? '/admin' : '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    let active = true;
    fetchSession()
      .then((data) => {
        if (active) setAuth(data);
      })
      .catch((err) => {
        if (active) setAuthError(err.message);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function navigateTo(nextPath) {
    const normalized = nextPath.startsWith('/admin') ? '/admin' : '/';
    if (window.location.pathname !== normalized) {
      window.history.pushState({}, '', normalized);
    }
    setRoute(normalized);
  }

  async function handleLogout() {
    try {
      await logoutSession();
    } catch {
      // Clear local session state even if request fails
    }
    setAuth((prev) => ({
      authenticated: false,
      kind: null,
      user: null,
      admin: null,
      adminConfigured: prev.adminConfigured,
    }));
  }

  const summary = useMemo(() => computeAssessmentSummary(form), [form]);
  const isAssessmentComplete =
    summary.total !== null && summary.missing.length === 0;

  useEffect(() => {
    const canViewDashboard =
      route === '/' &&
      auth.authenticated &&
      (auth.kind === 'admin' || auth.user?.status === 'approved');
    if (!canViewDashboard) return undefined;

    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        if (!isAssessmentComplete) {
          e.preventDefault();
          alert(
            'Complete all 5 scoring factors (100% Completion Progress) before printing.'
          );
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [route, auth, isAssessmentComplete]);
  const hasSiteCoords =
    parseFinite(form.clat) !== null && parseFinite(form.clon) !== null;

  function handleFieldChange(field, value) {
    setSubmitStatus({ success: '', error: '' });
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function handleSignOffChange(group, index, field, value) {
    setForm((prev) => ({
      ...prev,
      signOff: {
        ...prev.signOff,
        [group]: prev.signOff[group].map((item, idx) =>
          idx === index ? { ...item, [field]: value } : item
        ),
      },
    }));
  }

  function handleAddSignOffRow(group) {
    setForm((prev) => ({
      ...prev,
      signOff: {
        ...prev.signOff,
        [group]: [...prev.signOff[group], { name: '', role: '' }],
      },
    }));
  }

  function handleRemoveSignOffRow(group, index) {
    setForm((prev) => ({
      ...prev,
      signOff: {
        ...prev.signOff,
        [group]:
          prev.signOff[group].length > 1
            ? prev.signOff[group].filter((_, idx) => idx !== index)
            : prev.signOff[group],
      },
    }));
  }

  function calcGpsStraightLine(currentForm) {
    const a = parseFinite(currentForm.tlat);
    const b = parseFinite(currentForm.tlon);
    const c = parseFinite(currentForm.dlat);
    const d = parseFinite(currentForm.dlon);
    if ([a, b, c, d].some((x) => x === null)) {
      return null;
    }
    const dist = haversineMeters(a, b, c, d);
    setGpsDistanceText(
      `Automatic endpoint GPS distance: ${dist.toFixed(1)} m (straight-line preliminary estimate).`
    );
    return dist;
  }

  async function getElevations(currentForm = form) {
    const a = parseFinite(currentForm.tlat);
    const b = parseFinite(currentForm.tlon);
    const c = parseFinite(currentForm.dlat);
    const d = parseFinite(currentForm.dlon);
    if ([a, b, c, d].some((x) => x === null)) {
      alert('Enter tapping and dead-end GPS coordinates first.');
      return;
    }

    const dist = calcGpsStraightLine(currentForm);
    if (!dist || dist <= 0) {
      alert('Tapping point and dead-end coordinates must be different.');
      return;
    }

    const step = 100;
    const distances = [];
    for (let x = 0; x < dist; x += step) {
      distances.push(x);
    }
    distances.push(dist);

    const lats = distances.map((x) => a + (c - a) * (x / dist));
    const lons = distances.map((x) => b + (d - b) * (x / dist));

    setElevStatus(
      `Retrieving elevations for ${distances.length} points (${distances.length - 1} segments of 100 m)…`
    );

    try {
      const url = `https://api.open-meteo.com/v1/elevation?latitude=${lats.join(',')}&longitude=${lons.join(',')}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Elevation service response ${res.status}`);
      const json = await res.json();
      if (!json.elevation || json.elevation.length < distances.length) {
        throw new Error('Incomplete elevation data returned');
      }

      const elevs = json.elevation;
      const nextSegments = [];
      for (let i = 0; i < distances.length - 1; i++) {
        const segLen = distances[i + 1] - distances[i];
        const delta = Math.abs(elevs[i + 1] - elevs[i]);
        const segSlope = segLen > 0 ? (delta / segLen) * 100 : 0;
        nextSegments.push({
          index: i + 1,
          from: distances[i],
          to: distances[i + 1],
          e1: elevs[i],
          e2: elevs[i + 1],
          delta,
          slope: segSlope,
        });
      }

      const avgDelta =
        nextSegments.reduce((acc, s) => acc + s.delta, 0) / nextSegments.length;
      const avgSlope =
        nextSegments.reduce((acc, s) => acc + s.slope, 0) / nextSegments.length;

      setSegmentData(nextSegments);
      setForm((prev) => {
        const shouldAutoDist =
          parseFinite(prev.distance) === null || distanceAutoRef.current;
        if (shouldAutoDist) {
          distanceAutoRef.current = true;
        }
        const nextDistance = shouldAutoDist ? dist.toFixed(1) : prev.distance;
        const nextMvKm =
          shouldAutoDist || String(prev.mvKm ?? '').trim() === ''
            ? computeMvKmFromDistance(nextDistance)
            : prev.mvKm;
        return {
          ...prev,
          telev: String(elevs[0]),
          delev: String(elevs[elevs.length - 1]),
          distance: nextDistance,
          mvKm: nextMvKm,
          diff: avgDelta.toFixed(2),
          slope: avgSlope.toFixed(2),
        };
      });

      setElevStatus(
        `Loaded ${nextSegments.length} segment(s) (~100 m intervals). Avg |ΔE| = ${avgDelta.toFixed(2)} m, Avg slope = ${avgSlope.toFixed(2)}%. Verify with survey data.`
      );
    } catch (err) {
      setElevStatus('Elevation lookup failed. Enter surveyed elevations manually.');
      alert(err.message);
    }
  }

  function autoTopography(
    fetchElevation = false,
    currentForm = form,
    currentSegments = segmentData,
    syncMvKm = false
  ) {
    const dist = calcGpsStraightLine(currentForm);
    const nextForm = { ...currentForm };

    if (
      dist !== null &&
      (parseFinite(nextForm.distance) === null || distanceAutoRef.current)
    ) {
      nextForm.distance = dist.toFixed(1);
      distanceAutoRef.current = true;
      nextForm.mvKm = computeMvKmFromDistance(nextForm.distance);
    } else if (syncMvKm) {
      nextForm.mvKm = computeMvKmFromDistance(nextForm.distance);
    }

    const e1 = parseFinite(nextForm.telev);
    const e2 = parseFinite(nextForm.delev);
    const route = parseFinite(nextForm.distance);

    if (
      !currentSegments.length &&
      e1 !== null &&
      e2 !== null &&
      route !== null &&
      route > 0
    ) {
      const delta = Math.abs(e2 - e1);
      nextForm.diff = delta.toFixed(2);
      nextForm.slope = ((delta / route) * 100).toFixed(2);
    }

    setForm(nextForm);

    if (
      fetchElevation &&
      parseFinite(nextForm.tlat) !== null &&
      parseFinite(nextForm.tlon) !== null &&
      parseFinite(nextForm.dlat) !== null &&
      parseFinite(nextForm.dlon) !== null
    ) {
      getElevations(nextForm);
    }
  }

  async function getWeather(currentForm = form) {
    const lat = parseFinite(currentForm.clat);
    const lon = parseFinite(currentForm.clon);
    if (lat === null || lon === null) {
      alert('Enter or capture the center-of-site GPS coordinates first.');
      return;
    }

    setWeatherStatus('Retrieving current weather at site GPS…');
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m&timezone=auto`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Weather service response ${res.status}`);
      const json = await res.json();
      if (!json.current) throw new Error('No current weather data returned');

      const t = json.current.temperature_2m;
      const rh = json.current.relative_humidity_2m;
      const thi = calculateThiValue(t, rh);

      setForm((prev) => ({
        ...prev,
        temp: String(t),
        rh: String(rh),
        thi: thi.toFixed(2),
      }));
      setWeatherStatus(
        `Weather estimate ${json.current.time}; source Open-Meteo. Grid estimate, not a local instrument measurement.`
      );
    } catch (err) {
      setWeatherStatus(
        'Automatic weather lookup failed. Enter approved station or measured values manually.'
      );
      alert(err.message);
    }
  }

  async function getRoadDistance(currentForm = form) {
    const a = parseFinite(currentForm.olat);
    const b = parseFinite(currentForm.olon);
    const c = parseFinite(currentForm.clat);
    const d = parseFinite(currentForm.clon);
    if ([a, b, c, d].some((x) => x === null)) {
      alert('Enter the EEU Regional Office GPS and site center GPS coordinates first.');
      return;
    }

    setRouteStatus('Finding practical road route…');
    try {
      const url = `https://router.project-osrm.org/route/v1/driving/${b},${a};${d},${c}?overview=false`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Routing service response ${res.status}`);
      const json = await res.json();
      if (json.code !== 'Ok' || !json.routes?.length) {
        throw new Error('No drivable route returned');
      }

      const km = json.routes[0].distance / 1000;
      setForm((prev) => ({ ...prev, officeKm: km.toFixed(1) }));
      setRouteStatus(
        `Road route distance: ${km.toFixed(1)} km (OpenStreetMap/OSRM; verify actual practical travel route).`
      );
    } catch (err) {
      setRouteStatus(
        'Automatic routing unavailable. Enter verified practical road distance manually; do not use straight-line distance.'
      );
      alert(err.message);
    }
  }

  function handleGpsCapture(latId, lonId) {
    if (!navigator.geolocation) {
      alert('GPS is not supported by this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const latVal = pos.coords.latitude.toFixed(7);
        const lonVal = pos.coords.longitude.toFixed(7);
        const nextForm = { ...form, [latId]: latVal, [lonId]: lonVal };
        setForm(nextForm);

        if (latId === 'clat') {
          lastWeatherKeyRef.current = `${latVal},${lonVal}`;
          getWeather(nextForm);
          if (
            parseFinite(nextForm.olat) !== null &&
            parseFinite(nextForm.olon) !== null
          ) {
            getRoadDistance(nextForm);
          }
        }
        if (latId === 'tlat' || latId === 'dlat') {
          lastLineKeyRef.current = `${nextForm.tlat},${nextForm.tlon},${nextForm.dlat},${nextForm.dlon}`;
          autoTopography(true, nextForm, segmentData);
        }
      },
      (err) => alert(`Could not get GPS: ${err.message}`),
      { enableHighAccuracy: true, timeout: 15000 }
    );
  }

  function handleMapSelect(targetKey, latVal, lonVal) {
    const fieldMap = {
      office: ['olat', 'olon'],
      center: ['clat', 'clon'],
      tapping: ['tlat', 'tlon'],
      deadend: ['dlat', 'dlon'],
    };
    const pair = fieldMap[targetKey];
    if (!pair) return;

    const [latId, lonId] = pair;
    const nextForm = { ...form, [latId]: latVal, [lonId]: lonVal };
    setForm(nextForm);

    if (targetKey === 'office') {
      if (
        parseFinite(nextForm.clat) !== null &&
        parseFinite(nextForm.clon) !== null
      ) {
        getRoadDistance(nextForm);
      }
    } else if (targetKey === 'center') {
      lastWeatherKeyRef.current = `${latVal},${lonVal}`;
      getWeather(nextForm);
      if (
        parseFinite(nextForm.olat) !== null &&
        parseFinite(nextForm.olon) !== null
      ) {
        getRoadDistance(nextForm);
      }
    } else if (targetKey === 'tapping' || targetKey === 'deadend') {
      lastLineKeyRef.current = `${nextForm.tlat},${nextForm.tlon},${nextForm.dlat},${nextForm.dlon}`;
      autoTopography(true, nextForm, segmentData);
    }
  }

  function handleCenterCoordsBlur() {
    if (parseFinite(form.clat) !== null && parseFinite(form.clon) !== null) {
      const key = `${form.clat},${form.clon}`;
      if (key !== lastWeatherKeyRef.current) {
        lastWeatherKeyRef.current = key;
        getWeather(form);
      }
    }
  }

  function handleLineCoordsBlur() {
    const key = `${form.tlat},${form.tlon},${form.dlat},${form.dlon}`;
    if (key !== lastLineKeyRef.current) {
      lastLineKeyRef.current = key;
      autoTopography(true, form, segmentData);
    }
  }

  function handleDistanceChange(value) {
    distanceAutoRef.current = false;
    setSegmentData([]);
    const nextForm = {
      ...form,
      distance: value,
      mvKm: computeMvKmFromDistance(value),
    };
    autoTopography(false, nextForm, [], true);
  }

  function handleElevationChange(field, value) {
    setSegmentData([]);
    const nextForm = { ...form, [field]: value };
    autoTopography(false, nextForm, []);
  }

  function handleCalcSlope() {
    if (segmentData.length) {
      const avgDelta =
        segmentData.reduce((acc, s) => acc + s.delta, 0) / segmentData.length;
      const avgSlope =
        segmentData.reduce((acc, s) => acc + s.slope, 0) / segmentData.length;
      setForm((prev) => ({
        ...prev,
        diff: avgDelta.toFixed(2),
        slope: avgSlope.toFixed(2),
      }));
      return;
    }

    const e1 = parseFinite(form.telev);
    const e2 = parseFinite(form.delev);
    const dist = parseFinite(form.distance);
    if (e1 === null || e2 === null || dist === null || dist <= 0) {
      alert(
        'Enter both elevations and the actual horizontal MV route distance in metres, or click "Refresh 100 m elevations from GPS".'
      );
      return;
    }

    const delta = Math.abs(e2 - e1);
    setForm((prev) => ({
      ...prev,
      diff: delta.toFixed(2),
      slope: ((delta / dist) * 100).toFixed(2),
    }));
  }

  function handleCalcThi() {
    const t = parseFinite(form.temp);
    const rh = parseFinite(form.rh);
    if (t === null || rh === null || rh < 0 || rh > 100) {
      alert('Enter temperature and relative humidity from 0 to 100%.');
      return;
    }
    const thi = calculateThiValue(t, rh);
    setForm((prev) => ({ ...prev, thi: thi.toFixed(2) }));
  }

  async function handleSubmitAssessment() {
    if (!isAssessmentComplete) {
      setSubmitStatus({
        success: '',
        error:
          'Complete all 5 scoring factors (100% Completion Progress) before submitting.',
      });
      return;
    }

    setSubmitting(true);
    setSubmitStatus({ success: '', error: '' });
    try {
      const res = await submitAssessment({
        formData: form,
        segmentsData: segmentData,
        scoresData: summary.scores,
        totalScore: summary.total,
        category: summary.category,
        categoryFactor: summary.categoryFactor,
      });
      const saved = res.assessment;
      setSubmitStatus({
        success: `Submitted and saved (#${saved.id})${saved.project ? ` for "${saved.project}"` : ''}. Available in Admin Portal.`,
        error: '',
      });
    } catch (err) {
      setSubmitStatus({ success: '', error: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  function handlePrintAssessment() {
    if (!isAssessmentComplete) {
      setSubmitStatus({
        success: '',
        error:
          'Complete all 5 scoring factors (100% Completion Progress) before printing.',
      });
      return;
    }
    window.print();
  }

  function handleOpenSubmittedAssessment(assessment) {
    const defaults = createInitialFormState();
    setForm({
      ...defaults,
      ...(assessment.formData || {}),
      signOff: assessment.formData?.signOff || defaults.signOff,
    });
    setSegmentData(
      Array.isArray(assessment.segmentsData) ? assessment.segmentsData : []
    );
    setSubmitStatus({ success: '', error: '' });
    setLoadedContext({
      id: assessment.id,
      user: assessment.user,
      createdAt: assessment.createdAt,
    });
    navigateTo('/');
  }

  function handleResetForm() {
    if (window.confirm('Clear all assessment entries?')) {
      const cleared = createInitialFormState();
      cleared.date = '';
      setForm(cleared);
      setSegmentData([]);
      setGpsDistanceText('');
      setElevStatus(INITIAL_STATUS.elev);
      setWeatherStatus(INITIAL_STATUS.weather);
      setRouteStatus(INITIAL_STATUS.route);
      setSubmitStatus({ success: '', error: '' });
      setLoadedContext(null);
      distanceAutoRef.current = true;
      lastWeatherKeyRef.current = '';
      lastLineKeyRef.current = '';
    }
  }

  if (authLoading) {
    return (
      <div className="auth-shell">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <EeuLogo size={42} />
          <p className="muted" style={{ marginTop: '14px', marginBottom: 0 }}>
            Checking session…
          </p>
        </div>
      </div>
    );
  }

  if (authError) {
    return (
      <div className="auth-shell">
        <div className="auth-card">
          <EeuLogo size={42} />
          <div className="error" style={{ marginTop: '16px' }}>
            Could not reach authentication server: {authError}
          </div>
          <div className="actions" style={{ marginTop: '14px' }}>
            <button
              type="button"
              className="btn"
              onClick={() => window.location.reload()}
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (route === '/admin') {
    return (
      <AdminPage
        auth={auth}
        onAuthenticated={setAuth}
        onLogout={handleLogout}
        onNavigateHome={() => navigateTo('/')}
        onOpenAssessment={handleOpenSubmittedAssessment}
      />
    );
  }

  if (!auth.authenticated) {
    return (
      <AuthPage
        onAuthenticated={setAuth}
        onNavigateAdmin={() => navigateTo('/admin')}
      />
    );
  }

  if (auth.kind === 'user' && auth.user?.status !== 'approved') {
    return (
      <PendingApprovalPage
        user={auth.user}
        onSessionChange={setAuth}
        onLogout={handleLogout}
        onNavigateAdmin={() => navigateTo('/admin')}
      />
    );
  }

  return (
    <div className="dashboard-shell">
      <Sidebar summary={summary} hasSiteCoords={hasSiteCoords} />

      <div className="dashboard-main-wrap">
        <Topbar
          project={form.project}
          date={form.date}
          urban={form.urban}
          auth={auth}
          onReset={handleResetForm}
          onNavigateAdmin={() => navigateTo('/admin')}
          onLogout={handleLogout}
        />

        <main className="dashboard-content">
          <div className="print-header">
            <EeuLogo size={38} />
            <div style={{ textAlign: 'right' }}>
              <strong style={{ fontSize: '15px' }}>
                {form.project.trim() || 'EEU Site Category Assessment'}
              </strong>
              <div className="small">{form.date || 'Assessment Report'}</div>
            </div>
          </div>

          <KpiStrip form={form} summary={summary} />

          <div className="workspace-grid">
            <div className="workspace-main">
              {loadedContext && (
                <div className="notice" style={{ borderLeftColor: 'var(--eeu-green-dark)', background: 'var(--eeu-green-soft)', borderColor: 'var(--eeu-green)', color: '#1b3e20' }}>
                  <b>Viewing submitted assessment #{loadedContext.id}</b>
                  {loadedContext.user && (
                    <>
                      {' '}
                      by{' '}
                      <b>
                        {loadedContext.user.firstName}{' '}
                        {loadedContext.user.lastName}
                      </b>{' '}
                      (EEU ID: {loadedContext.user.eeuId}, Role:{' '}
                      {loadedContext.user.role})
                    </>
                  )}{' '}
                  · Submitted {new Date(loadedContext.createdAt).toLocaleString()}
                </div>
              )}

              <div className="notice">
                <b>Method note:</b> This tool applies the weights, scoring bands
                and category thresholds as per approved procedure. It is an
                assessment aid-not an EEU approval, official certification, or
                substitute for the currently authorized EEU procedure. Confirm
                the applicable revision and obtain authorized review before
                using a result for contract/payment decisions.
              </div>

              <SiteFormSection
                form={form}
                onFieldChange={handleFieldChange}
                onGpsCapture={handleGpsCapture}
                onMapSelect={handleMapSelect}
                onGetElevations={() => getElevations(form)}
                onGetWeather={() => getWeather(form)}
                onCenterCoordsBlur={handleCenterCoordsBlur}
                onLineCoordsBlur={handleLineCoordsBlur}
                onElevationChange={handleElevationChange}
                elevStatus={elevStatus}
                weatherStatus={weatherStatus}
              />

              <RoadFormSection form={form} onFieldChange={handleFieldChange} />

              <TerrainFormSection
                form={form}
                segmentData={segmentData}
                gpsDistanceText={gpsDistanceText}
                terrainScore={summary.scores.terrain}
                onFieldChange={handleFieldChange}
                onDistanceChange={handleDistanceChange}
                onGetElevations={() => getElevations(form)}
                onCalcSlope={handleCalcSlope}
              />

              <ClimateFormSection
                form={form}
                climateScore={summary.scores.climate}
                onFieldChange={handleFieldChange}
                onCalcThi={handleCalcThi}
              />

              <LaborFormSection form={form} onFieldChange={handleFieldChange} />

              <RemotenessFormSection
                form={form}
                remoteScore={summary.scores.remote}
                routeStatus={routeStatus}
                onFieldChange={handleFieldChange}
                onGetRoadDistance={() => getRoadDistance(form)}
              />

              <ResultSection
                summary={summary}
                signOff={form.signOff}
                onSignOffChange={handleSignOffChange}
                onAddSignOffRow={handleAddSignOffRow}
                onRemoveSignOffRow={handleRemoveSignOffRow}
                onSubmitAssessment={handleSubmitAssessment}
                submitting={submitting}
                submitStatus={submitStatus}
                onPrint={handlePrintAssessment}
                onReset={handleResetForm}
              />

              <section className="card no-print" aria-label="Manual and Procedure">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <h2 style={{ margin: 0, fontSize: '16px', border: 0, padding: 0 }}>
                      Manual &amp; Procedure Reference
                    </h2>
                    <p className="card-subtitle">
                      Open the official EEU Site Category Study procedure document
                    </p>
                  </div>
                  <a
                    className="btn secondary"
                    href="https://drive.google.com/file/d/1twimHtlsXH_DqD5KWNJsHnCkI_TagTJk/view?usp=drivesdk"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Read the Manual/Procedure
                  </a>
                </div>
              </section>
            </div>

            <LiveSummaryRail
              summary={summary}
              onSubmitAssessment={handleSubmitAssessment}
              submitting={submitting}
              submitStatus={submitStatus}
              onPrint={handlePrintAssessment}
              onReset={handleResetForm}
            />
          </div>

          <footer className="dashboard-footer">
            <p>
              <b>Website Developed By:</b>
            </p>
            <p>
              Engineer Gemechu Bayissa Benti (MBA, BSc) · Email:{' '}
              <a
                href="mailto:gemeppm@gmail.com"
                style={{ color: 'var(--eeu-green-dark)' }}
              >
                gemeppm@gmail.com
              </a>
            </p>
            <p>
              Abdi Bayisa (Junior Engineer) · Email:{' '}
              <a
                href="mailto:abdibaye0902@gmail.com"
                style={{ color: 'var(--eeu-green-dark)' }}
              >
                abdibaye0902@gmail.com
              </a>
            </p>
            <p>
              <b>References:</b> Revised Flat Rate Price Manual for Outsourcing
              Distribution Line Construction and Maintenance Services, Section
              13 (Pages 49–53). Online services for weather, elevation, and
              road-distance calculations may be used to obtain preliminary
              estimates. However, all estimated data must be verified and
              validated before final categorization and official approval.
            </p>
          </footer>
        </main>
      </div>
    </div>
  );
}
