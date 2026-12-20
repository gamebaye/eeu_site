export const WEIGHTS = {
  road: 0.25,
  terrain: 0.25,
  climate: 0.20,
  labor: 0.20,
  remote: 0.10,
};

export const SCORE_LABELS = {
  road: 'Road/accessibility',
  terrain: 'Topography',
  climate: 'Climate',
  labor: 'Labor',
  remote: 'Remoteness',
};

export const TERRAIN_BANDS = [
  '',
  'Plain (0–5%)',
  'Semi-hilly (>5–15%)',
  'Hilly (>15–30%)',
  'Mountainous (>30%)',
];

export const INITIAL_STATUS = {
  elev: 'Indicative terrain elevation lookup; verify with survey.',
  weather: 'Uses Open-Meteo current weather at the center GPS coordinates.',
  route: 'Requires Regional Office GPS and site center GPS. Uses OpenStreetMap OSRM road routing.',
};

export function createSignOffSlots() {
  return [{ name: '', role: '' }];
}

export function createInitialFormState() {
  return {
    project: '',
    region: '',
    zone: '',
    woreda: '',
    town: '',
    office: '',
    olat: '',
    olon: '',
    mvKm: '',
    lvKm: '',
    urban: 'no',
    date: new Date().toISOString().slice(0, 10),
    clat: '',
    clon: '',
    tlat: '',
    tlon: '',
    dlat: '',
    dlon: '',
    telev: '',
    delev: '',
    distance: '',
    diff: '',
    slope: '',
    roadScore: '1',
    roadNote: '',
    roadRemark: '',
    terrainNote: '',
    temp: '',
    rh: '',
    thi: '',
    climateNote: '',
    laborScore: '1',
    laborNote: '',
    laborRemark: '',
    officeKm: '',
    remoteNote: '',
    signOff: {
      preparedBy: createSignOffSlots(),
      checkedBy: createSignOffSlots(),
      approvedBy: createSignOffSlots(),
    },
  };
}

export function parseFinite(val) {
  const x = parseFloat(val);
  return Number.isFinite(x) ? x : null;
}

export function hasAnyFilled(...values) {
  return values.some((val) => String(val ?? '').trim() !== '');
}

export function haversineMeters(a, b, c, d) {
  const r = Math.PI / 180;
  const R = 6371000;
  const dl = (c - a) * r;
  const dn = (d - b) * r;
  const q =
    Math.sin(dl / 2) ** 2 +
    Math.cos(a * r) * Math.cos(c * r) * Math.sin(dn / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(q));
}

export function calculateThiValue(temp, rh) {
  return temp - (0.55 - 0.0055 * rh) * (temp - 14.5);
}

export function computeMvKmFromDistance(distanceMeters) {
  const d = parseFinite(distanceMeters);
  if (d === null || d < 0) return '';
  return ((d * 1.3) / 1000).toFixed(2);
}

export function computeScores(form) {
  const road = Number(form.roadScore);
  const labor = Number(form.laborScore);
  const dist = parseFinite(form.officeKm);
  const sl = parseFinite(form.slope);
  const thi = parseFinite(form.thi);

  const terrain =
    sl === null ? null : sl <= 5 ? 1 : sl <= 15 ? 2 : sl <= 30 ? 3 : 4;
  const climate =
    thi === null ? null : thi < 21 ? 1 : thi < 26 ? 2 : thi < 28 ? 3 : 4;
  const remote =
    dist === null ? null : dist <= 50 ? 1 : dist <= 100 ? 2 : dist <= 200 ? 3 : 4;

  return { road, terrain, climate, labor, remote };
}

export function computeAssessmentSummary(form) {
  const scores = computeScores(form);
  const missing = Object.entries(scores)
    .filter(([, value]) => value === null)
    .map(([key]) => key);

  const total = missing.length
    ? null
    : Object.entries(scores).reduce((acc, [key, value]) => acc + value * WEIGHTS[key], 0);

  const category =
    total === null
      ? null
      : form.urban === 'yes'
        ? 'Category IV'
        : total <= 1.5
          ? 'Category I'
          : total <= 2.2
            ? 'Category II'
            : 'Category III';

  const categoryFactor =
    category === 'Category I'
      ? 1
      : category === 'Category II'
        ? 1.2
        : category === 'Category III'
          ? 1.35
          : category === 'Category IV'
            ? 1.15
            : null;

  return { scores, missing, total, category, categoryFactor };
}

export function buildPayload(form, segmentData) {
  const { scores, total, category, categoryFactor } = computeAssessmentSummary(form);
  const remoteScore = scores.remote !== null ? `${scores.remote} / 4` : '';
  return {
    ...form,
    remoteScore,
    segments100m: segmentData,
    scores,
    weights: WEIGHTS,
    total,
    category,
    categoryFactor,
  };
}

export function buildCsvContent(payload) {
  const rows = [
    ['Factor', 'Score', 'Weight', 'Weighted score'],
    ...Object.entries(payload.scores).map(([k, x]) => [
      k,
      x ?? '',
      WEIGHTS[k],
      x === null ? '' : (x * WEIGHTS[k]).toFixed(2),
    ]),
    ['Avg 100m Segments', payload.segments100m.length, '', ''],
    ['Total', payload.total ?? '', '', ''],
    ['Category', payload.category ?? '', '', ''],
    ['Category factor', payload.categoryFactor ?? '', '', ''],
  ];

  return rows
    .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(','))
    .join('\n');
}

export function triggerDownload(content, mimeType, filename) {
  const blob = new Blob([content], { type: mimeType });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}
