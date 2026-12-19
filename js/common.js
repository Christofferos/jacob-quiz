/* Shared helpers for host and player pages. */
const PEER_PREFIX = 'jacob-bday-quiz-v1-';
const SHAPES = ['▲', '◆', '●', '■'];
const TEAM_COLORS = ['#e21b3c', '#1368ce', '#d89e00', '#26890c', '#864cbf', '#0aa3a3', '#ff6f00', '#c2185b', '#5d4037', '#455a64'];

const peerOptions = { debug: 1 };

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function fmtValue(q, v) {
  if (q.unit === 'time') {
    const h = Math.floor(v / 60), m = v % 60;
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  }
  return Number(v).toLocaleString('sv-SE') + (q.unit ? ' ' + q.unit : '');
}

function haversineKm(a, b) {
  const R = 6371, toRad = d => d * Math.PI / 180;
  const dLat = toRad(b[0] - a[0]), dLng = toRad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Labels for a quiz question's options. Picture options may leave them out and get "Bild 1 ▲" etc. */
function optionLabels(q) {
  return q.options || q.images.map((_, k) => `Bild ${k + 1} ${SHAPES[k]}`);
}

/**
 * Picture options for a quiz question: one tile per image, marked with its answer shape.
 * tile(k) may return { tag, cls, extra } to change the element, add classes or add HTML inside.
 */
function imageGridHtml(q, tile = () => ({})) {
  return `<div class="pick-grid n${q.images.length}" style="--n:${q.images.length}">${q.images.map((src, k) => {
    const t = tile(k), tag = t.tag || 'div';
    return `<${tag} class="pick c${k} ${t.cls || ''}" data-v="${k}"><img src="${esc(src)}" alt=""><span class="shape">${SHAPES[k]}</span>${t.extra || ''}</${tag}>`;
  }).join('')}</div>`;
}

/** The text that describes the correct answer. */
function answerText(q) {
  switch (q.type) {
    case 'quiz': return optionLabels(q)[q.answer];
    case 'truefalse': return q.answer ? 'Sant' : 'Falskt';
    case 'slider': return fmtValue(q, q.answer);
    case 'order': return q.items.join(' → ');
    case 'map': return q.answerLabel || 'Se kartan';
  }
  return '';
}

/** Where question i sits among the real questions. Practice questions are not counted. */
function questionPos(questions, i) {
  const real = questions.filter(q => !q.practice);
  return { practice: !!questions[i].practice, num: questions.slice(0, i + 1).filter(q => !q.practice).length, total: real.length };
}

/**
 * Score one answer. elapsed and limit are seconds.
 * Correct answers get 500–1000 points depending on speed (like Kahoot).
 * Sliders get that amount multiplied by how close the guess was.
 */
function scoreAnswer(q, value, elapsed, limit) {
  const speed = Math.max(0, Math.min(1, elapsed / limit));
  const full = Math.round(1000 * (1 - speed / 2));
  let accuracy = 0;
  switch (q.type) {
    case 'quiz':
      accuracy = value === q.answer ? 1 : 0; break;
    case 'truefalse':
      accuracy = value === q.answer ? 1 : 0; break;
    case 'order':
      accuracy = Array.isArray(value) && value.every((v, i) => v === i) && value.length === q.items.length ? 1 : 0; break;
    case 'map':
      accuracy = Array.isArray(value) && haversineKm(value, q.answer) <= q.radiusKm ? 1 : 0; break;
    case 'slider': {
      const err = Math.abs(Number(value) - q.answer);
      // Halves for every `halfPointsAt` you are off: close = lots of points, far = tapers towards 0.
      accuracy = Math.pow(0.5, err / q.halfPointsAt);
      if (accuracy < 0.02) accuracy = 0;
      break;
    }
  }
  const points = Math.round(full * accuracy);
  return { correct: q.type === 'slider' ? accuracy >= 0.9 : accuracy === 1, points, accuracy };
}

/** Strip the answer so phones can't peek. */
function publicQuestion(q, orderShuffle) {
  const p = { type: q.type, text: q.text, emoji: q.emoji };
  if (q.type === 'quiz') Object.assign(p, { options: optionLabels(q), images: q.images });
  if (q.type === 'slider') Object.assign(p, { min: q.min, max: q.max, step: q.step || 1, bigStep: q.bigStep || 10, unit: q.unit });
  if (q.type === 'order') p.items = orderShuffle.map(i => ({ i, text: q.items[i] }));
  if (q.type === 'map') p.markers = q.markers || [];
  return p;
}

/** Leaflet map with labelled markers. Returns the L.Map. */
function makeMap(el, q, onPick) {
  const map = L.map(el, { zoomControl: true, attributionControl: true });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
  const pts = (q.markers || []).map(m => m.pos);
  (q.markers || []).forEach(m => {
    const cm = L.circleMarker(m.pos, { radius: 9, color: '#fff', weight: 2, fillColor: '#46178f', fillOpacity: 1 })
      .bindTooltip(esc(m.label), { permanent: true, direction: 'top', className: 'map-label', offset: [0, -8] })
      .addTo(map);
    if (onPick) cm.on('click', e => { L.DomEvent.stopPropagation(e); onPick(m.pos); });
  });
  if (onPick) map.on('click', e => onPick([e.latlng.lat, e.latlng.lng]));
  if (pts.length > 1) map.fitBounds(pts, { padding: [40, 40] });
  else map.setView(pts[0] || q.answer, 6);
  setTimeout(() => map.invalidateSize(), 50);
  return map;
}

function pinIcon(color, label) {
  return L.divIcon({
    className: 'pin-wrap',
    html: `<div class="pin" style="background:${color}"></div>${label ? `<div class="pin-label" style="background:${color}">${esc(label)}</div>` : ''}`,
    iconSize: [28, 28], iconAnchor: [14, 28],
  });
}

/** Lightweight confetti burst on a full-screen canvas. */
function confetti(duration = 6000) {
  const c = document.createElement('canvas');
  c.className = 'confetti';
  document.body.appendChild(c);
  const ctx = c.getContext('2d');
  const resize = () => { c.width = innerWidth; c.height = innerHeight; };
  resize(); addEventListener('resize', resize);
  const colors = ['#e21b3c', '#1368ce', '#d89e00', '#26890c', '#fff', '#ff9ff3'];
  const parts = Array.from({ length: 220 }, () => ({
    x: Math.random() * c.width, y: -20 - Math.random() * c.height,
    w: 6 + Math.random() * 8, h: 8 + Math.random() * 10,
    vy: 2 + Math.random() * 4, vx: -1.5 + Math.random() * 3,
    r: Math.random() * Math.PI, vr: -0.2 + Math.random() * 0.4,
    color: colors[Math.floor(Math.random() * colors.length)],
  }));
  const end = performance.now() + duration;
  (function frame(t) {
    ctx.clearRect(0, 0, c.width, c.height);
    parts.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.r += p.vr;
      if (p.y > c.height && t < end) { p.y = -20; p.x = Math.random() * c.width; }
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.fillStyle = p.color; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
    });
    if (t < end + 4000) requestAnimationFrame(frame); else c.remove();
  })(performance.now());
}
