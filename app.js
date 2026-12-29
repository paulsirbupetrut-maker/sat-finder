'use strict';

/* ============================================================
   Găsitor Sateliți — aplicație web pentru antene parabolice
   Calculează azimut, elevație și rotația LNB pentru un satelit
   geostaționar, folosind GPS, busolă și senzori de înclinare.
   ============================================================ */

const SATELLITES = [
  { name: 'Hotbird 13°E — România, Italia, TV gratuit', lon: 13.0 },
  { name: 'Astra 19.2°E — Germania, Europa Centrală', lon: 19.2 },
  { name: 'Eutelsat 16°E — Total TV, Balcani', lon: 16.0 },
  { name: 'Eutelsat 9°E — Europa Centrală', lon: 9.0 },
  { name: 'Astra 4A 5°E — Nordic, Baltic', lon: 5.0 },
  { name: 'Thor 0.8°W — Nordic', lon: -0.8 },
  { name: 'Eutelsat 7°E — Turcia, Orientul Mijlociu', lon: 7.0 },
  { name: 'Türksat 42°E — Turcia', lon: 42.0 },
  { name: 'Astra 2E 28.2°E — UK (Sky/BBC)', lon: 28.2 },
  { name: 'Eutelsat 36°E — Rusia', lon: 36.0 },
  { name: 'Intelsat 20 68.5°E — Asia/Africa', lon: 68.5 },
  { name: 'Intelsat 905 24.5°W — Atlantic', lon: -24.5 },
  { name: 'Galaxy 19 97°W — SUA', lon: -97.0 },
  { name: '➕ Satelit personalizat (setează longitudinea)', lon: null },
];

// Stare
const state = {
  lat: 44.4268,   // București (implicit)
  lon: 26.1025,
  satLon: 13.0,
  heading: 0,     // busola telefonului (° de la Nord, clockwise)
  elevation: 0,   // înclinarea telefonului (° deasupra orizontului)
  az: null, el: null, skew: null,
  fovH: 60, fovV: 45,
  mode: 'compass',
};

// ---------- Matematică: unghiurile de vizualizare ----------
const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;
const RE = 6378.137;   // rază Pământ (km)
const RS = 42164.0;    // rază geostaționară (km)

function lookAngles(latDeg, lonDeg, satLonDeg) {
  const phi = latDeg * D2R, lam = lonDeg * D2R, lamS = satLonDeg * D2R;
  const xo = RE * Math.cos(phi) * Math.cos(lam);
  const yo = RE * Math.cos(phi) * Math.sin(lam);
  const zo = RE * Math.sin(phi);
  const xs = RS * Math.cos(lamS);
  const ys = RS * Math.sin(lamS);
  const zs = 0;
  const dx = xs - xo, dy = ys - yo, dz = zs - zo;

  const sP = Math.sin(phi), cP = Math.cos(phi);
  const sL = Math.sin(lam), cL = Math.cos(lam);

  const east  = -sL * dx + cL * dy;
  const north = -sP * cL * dx - sP * sL * dy + cP * dz;
  const up    =  cP * cL * dx + cP * sL * dy + sP * dz;

  let az = Math.atan2(east, north) * R2D;
  if (az < 0) az += 360;

  const horiz = Math.hypot(east, north);
  const el = Math.atan2(up, horiz) * R2D;

  // Rotația LNB (skew)
  const dL = lamS - lam;
  const skew = Math.atan2(Math.sin(dL), Math.tan(phi)) * R2D;

  return { az, el, skew };
}

function normAngle(a) { // -180..180
  a = a % 360;
  if (a > 180) a -= 360;
  if (a < -180) a += 360;
  return a;
}

// ---------- UI ----------
const $ = (id) => document.getElementById(id);

function buildSatellites() {
  const sel = $('sat');
  SATELLITES.forEach((s, i) => {
    const o = document.createElement('option');
    o.value = String(i);
    o.textContent = s.name;
    sel.appendChild(o);
  });
  sel.value = '0';
  sel.addEventListener('change', () => {
    const s = SATELLITES[+sel.value];
    if (s.lon === null) {
      $('customSat').classList.remove('hidden');
      const v = parseFloat($('customLon').value);
      state.satLon = isNaN(v) ? 13.0 : v;
    } else {
      $('customSat').classList.add('hidden');
      state.satLon = s.lon;
    }
    recompute();
  });
  $('customLon').addEventListener('input', () => {
    const v = parseFloat($('customLon').value);
    if (!isNaN(v)) { state.satLon = v; recompute(); }
  });
}

function recompute() {
  const r = lookAngles(state.lat, state.lon, state.satLon);
  state.az = r.az; state.el = r.el; state.skew = r.skew;

  $('az').textContent = r.az.toFixed(1);
  $('el').textContent = r.el.toFixed(1);
  $('skew').textContent = (r.skew >= 0 ? '+' : '') + r.skew.toFixed(1);

  const vis = $('visible');
  if (r.el < 0) {
    vis.textContent = '⚠️ Satelitul este sub orizont la această locație — nu se poate recepționa.';
    vis.style.color = 'var(--danger)';
  } else if (r.el < 10) {
    vis.textContent = '⚠️ Elevație foarte mică — verifică să nu ai copaci/clădiri în cale.';
    vis.style.color = 'var(--warn)';
  } else {
    vis.textContent = '✅ Satelit vizibil. Azimut = ' + r.az.toFixed(0) + '°, ridică antena ' + r.el.toFixed(0) + '°.';
    vis.style.color = 'var(--accent2)';
  }
}

// ---------- Locație ----------
function setupLocation() {
  $('lat').value = state.lat;
  $('lon').value = state.lon;
  const onInput = () => {
    const la = parseFloat($('lat').value);
    const lo = parseFloat($('lon').value);
    if (!isNaN(la)) state.lat = la;
    if (!isNaN(lo)) state.lon = lo;
    recompute();
  };
  $('lat').addEventListener('input', onInput);
  $('lon').addEventListener('input', onInput);

  $('locate').addEventListener('click', () => {
    if (!navigator.geolocation) {
      $('locStatus').textContent = 'GPS indisponibil în acest browser. Introdu manual.';
      return;
    }
    $('locStatus').textContent = 'Se citește locația…';
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        state.lat = pos.coords.latitude;
        state.lon = pos.coords.longitude;
        $('lat').value = state.lat.toFixed(4);
        $('lon').value = state.lon.toFixed(4);
        $('locStatus').textContent = '✅ Locație găsită.';
        recompute();
      },
      (err) => {
        $('locStatus').textContent = 'Nu s-a putut citi GPS-ul (' + err.message + '). Introdu manual.';
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });
}

// ---------- Senzori (busolă + înclinare) ----------
let headingRaw = null, elevationRaw = null;

function getScreenAngle() {
  const so = (screen.orientation && screen.orientation.angle) ||
             window.orientation || 0;
  return so;
}

function onOrient(e) {
  let heading, elevation;

  if (typeof e.webkitCompassHeading === 'number') {
    // iOS
    heading = e.webkitCompassHeading;
  } else if (e.absolute || e.alpha !== null) {
    // Android: alpha crește contrar acelor de ceas (de obicei)
    heading = 360 - (e.alpha || 0);
    heading = (heading + getScreenAngle()) % 360;
  } else {
    return;
  }

  // Înclinare: beta = înclinare față-înapoi. Telefon drept => ~90.
  if (typeof e.beta === 'number') {
    elevation = 90 - e.beta;
  } else {
    elevation = 0;
  }

  // Filtru trece-jos pentru stabilitate
  if (headingRaw === null) { headingRaw = heading; elevationRaw = elevation; }
  else {
    let diff = normAngle(heading - headingRaw);
    headingRaw = (headingRaw + diff * 0.2 + 360) % 360;
    elevationRaw = elevationRaw + (elevation - elevationRaw) * 0.2;
  }
  state.heading = headingRaw;
  state.elevation = Math.max(-90, Math.min(90, elevationRaw));
}

function enableSensors() {
  const needPermission = typeof DeviceOrientationEvent !== 'undefined' &&
    typeof DeviceOrientationEvent.requestPermission === 'function';
  const attach = () => {
    window.addEventListener('deviceorientationabsolute', onOrient, true);
    window.addEventListener('deviceorientation', onOrient, true);
  };
  if (needPermission) {
    DeviceOrientationEvent.requestPermission()
      .then((res) => { if (res === 'granted') attach(); else showSensorError(); })
      .catch(showSensorError);
  } else {
    attach();
  }
}

function showSensorError() {
  const el = $('sensorError');
  el.classList.remove('hidden');
  el.textContent = 'Busola/camera nu sunt permise sau indisponibile. Folosește valorile numerice și o busolă fizică. Pe telefon, permite accesul la senzori.';
}

// ---------- Randare ----------
function render() {
  // Busolă
  const ring = $('ring');
  const marker = $('satMarker');
  if (state.az !== null) {
    ring.style.transform = 'rotate(' + (-state.heading) + 'deg)';
    const angle = state.az - state.heading; // de la "sus" (unde arată telefonul)
    marker.style.transform = 'rotate(' + angle + 'deg) translate(0, -120px)';
  }

  // AR
  if (state.mode === 'ar' && state.az !== null) {
    const stage = document.querySelector('.ar-stage');
    const w = stage.clientWidth, h = stage.clientHeight;
    const cx = w / 2, cy = h / 2;
    const dAz = normAngle(state.az - state.heading);
    const dEl = state.el - state.elevation;
    let x = cx + (dAz / (state.fovH / 2)) * (w / 2);
    let y = cy - (dEl / (state.fovV / 2)) * (h / 2);

    const target = $('arTarget');
    const edge = $('arEdge');
    if (x >= 0 && x <= w && y >= 0 && y <= h) {
      target.style.display = 'block';
      target.style.left = x + 'px';
      target.style.top = y + 'px';
      edge.style.display = 'none';
    } else {
      // indicator la margine
      const ang = Math.atan2(y - cy, x - cx);
      const rx = Math.max(30, Math.min(w - 30, x));
      const ry = Math.max(30, Math.min(h - 30, y));
      edge.style.display = 'block';
      edge.textContent = '➤';
      edge.style.left = rx + 'px';
      edge.style.top = ry + 'px';
      edge.style.transform = 'translate(-50%, -50%) rotate(' + (ang * R2D + 90) + 'deg)';
      target.style.display = 'none';
    }
  }

  requestAnimationFrame(render);
}

// ---------- Cameră ----------
async function startCamera() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } }, audio: false
    });
    const v = $('video');
    v.srcObject = stream;
    await v.play().catch(() => {});
    // Încearcă să citească câmpul vizual real
    const track = stream.getVideoTracks()[0];
    if (track && track.getCapabilities) {
      const cap = track.getCapabilities();
      if (cap.fov) { state.fovH = cap.fov; state.fovV = cap.fov * 0.75; }
    }
  } catch (err) {
    showSensorError();
  }
}

// ---------- Moduri ----------
function setupModes() {
  $('modeCompass').addEventListener('click', () => {
    state.mode = 'compass';
    $('modeCompass').classList.add('active');
    $('modeAR').classList.remove('active');
    $('compassView').classList.remove('hidden');
    $('arView').classList.add('hidden');
  });
  $('modeAR').addEventListener('click', () => {
    state.mode = 'ar';
    $('modeAR').classList.add('active');
    $('modeCompass').classList.remove('active');
    $('arView').classList.remove('hidden');
    $('compassView').classList.add('hidden');
    startCamera();
  });
}

// ---------- Service Worker (offline) ----------
function registerSW() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

// ---------- Init ----------
function init() {
  buildSatellites();
  setupLocation();
  setupModes();
  enableSensors();
  recompute();
  registerSW();
  requestAnimationFrame(render);
}

document.addEventListener('DOMContentLoaded', init);
