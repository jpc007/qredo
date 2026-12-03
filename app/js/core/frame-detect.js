// =====================================================================
// QREDO - Cadrage d'un document photographié
// ---------------------------------------------------------------------
// 1. detectFrame      : PROPOSE les 4 coins de la partie utile (film de
//                       radio sur une table ou une vitre, écran, feuille).
// 2. warpPerspective  : redresse et recadre l'image selon 4 coins.
// 3. enhanceContrast  : renforce le contraste (les couleurs sont gardées :
//                       la grille rouge d'un ECG reste rouge).
//
// Tout est fait ici, en JavaScript simple (pas de bibliothèque) pour
// tourner sur les petits téléphones :
// - la détection travaille sur une copie de 256 px (quelques ms) ;
// - le redressement sort 2000 px au plus, par bandes, et libère tout de
//   suite les grandes images.
// Les coins sont une PROPOSITION : si rien de net n'est trouvé, on rend
// un cadre simple, un peu en retrait des bords (fallback: true).
// =====================================================================

const DETECT_SIDE = 256; // côté le plus long de la copie de travail
const INSET = 0.06; // cadre par défaut : 6 % en retrait des bords
const MIN_CONFIDENCE = 0.4; // en dessous : cadre par défaut
const MIN_AREA = 0.15; // la zone utile occupe 15 à 98 % de la photo
const MAX_AREA = 0.98;
const SURE = 0.75; // confiance à partir de laquelle on ne cherche pas plus loin
const TIME_BUDGET = 30; // millisecondes : au-delà, pas d'essai supplémentaire
const HULL_MAX = 14; // sommets gardés pour chercher le quadrilatère
const STRIP = 128; // hauteur des bandes (redressement, contraste)

const sizeOf = (s) => ({ w: s.naturalWidth || s.videoWidth || s.width, h: s.naturalHeight || s.videoHeight || s.height });
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// =====================================================================
// 1. Détection des 4 coins
// =====================================================================

/**
 * Propose le cadre du document.
 * @param {ImageBitmap|HTMLImageElement|HTMLCanvasElement} source
 * @returns {{corners: Array<{x:number,y:number}>, confidence: number, fallback: boolean}}
 *   coins en pixels de la source, ordre : haut-gauche, haut-droit, bas-droit, bas-gauche
 */
export function detectFrame(source) {
  const { w: W, h: H } = sizeOf(source);
  let best = null;
  try {
    if (W > 8 && H > 8) best = findBestQuad(source, W, H);
  } catch {
    best = null; // en cas de souci : cadre par défaut
  }
  if (best && best.confidence >= MIN_CONFIDENCE) {
    return { corners: best.corners, confidence: best.confidence, fallback: false };
  }
  return { corners: defaultCorners(W, H), confidence: best ? Math.min(best.confidence, MIN_CONFIDENCE - 0.01) : 0, fallback: true };
}

/** Cadre par défaut : rectangle un peu en retrait des bords. */
export function defaultCorners(W, H) {
  const dx = W * INSET;
  const dy = H * INSET;
  return [
    { x: dx, y: dy },
    { x: W - dx, y: dy },
    { x: W - dx, y: H - dy },
    { x: dx, y: H - dy },
  ];
}

function findBestQuad(source, W, H) {
  const started = performance.now();
  const k = Math.min(1, DETECT_SIDE / Math.max(W, H));
  const w = Math.max(8, Math.round(W * k));
  const h = Math.max(8, Math.round(H * k));
  const gray = blur(blur(grayscale(source, w, h), w, h), w, h);

  // Tableaux de travail, avec 1 pixel de marge tout autour de l'image :
  // les parcours n'ont plus à tester les bords (plus rapide).
  const pw = w + 2;
  const size = pw * (h + 2);
  const work = {
    w,
    h,
    pw,
    gray,
    labels: new Int32Array(size),
    stack: new Int32Array(size),
    outside: new Uint8Array(size),
    bx: new Float32Array(w * h),
    by: new Float32Array(w * h),
  };
  let best = null;
  const tryThreshold = (thr) => {
    // zone claire (écran, feuille, négatoscope) puis zone sombre (film)
    for (const bright of [true, false]) {
      for (const region of largestRegions(work, thr, bright)) {
        const cand = quadOfRegion(work, region);
        if (cand && (!best || cand.confidence > best.confidence)) best = cand;
      }
    }
  };
  const o = otsu(gray);
  tryThreshold(o.t);
  if (!best || best.confidence < SURE) {
    // Rien de net au seuil d'Otsu : essai à mi-chemin vers la moyenne de chaque
    // classe (film gris sur table claire, reflets, écran peu lumineux…)
    // Sur un téléphone très lent, on s'arrête dès que le temps prévu est dépassé.
    for (const thr of [Math.round((o.t + o.lo) / 2), Math.round((o.t + o.hi) / 2)]) {
      if (thr !== o.t && performance.now() - started < TIME_BUDGET) tryThreshold(thr);
    }
  }
  if (!best) return null;
  const sx = W / w;
  const sy = H / h;
  return {
    confidence: best.confidence,
    corners: best.quad.map((p) => ({ x: clamp(p.x * sx, 0, W), y: clamp(p.y * sy, 0, H) })),
  };
}

/** Copie réduite en niveaux de gris (0-255). */
function grayscale(source, w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const { w: W } = sizeOf(source);
  if (W > 3 * w) {
    // Grande image : réduction en deux temps (d'abord au double, puis de moitié),
    // bien plus rapide qu'un lissage "haute qualité" et sans effet d'escalier.
    const half = document.createElement('canvas');
    half.width = w * 2;
    half.height = h * 2;
    const hctx = half.getContext('2d');
    hctx.drawImage(source, 0, 0, half.width, half.height);
    ctx.drawImage(half, 0, 0, w, h);
    half.width = half.height = 0;
  } else ctx.drawImage(source, 0, 0, w, h);
  const px = ctx.getImageData(0, 0, w, h).data;
  canvas.width = canvas.height = 0;
  const gray = new Uint8Array(w * h);
  for (let i = 0, p = 0; i < gray.length; i++, p += 4) gray[i] = (px[p] * 77 + px[p + 1] * 150 + px[p + 2] * 29) >> 8;
  return gray;
}

/** Flou léger 3×3 (gomme le grain de la table, le bruit du capteur). */
function blur(src, w, h) {
  const tmp = new Uint8Array(src.length);
  const dst = new Uint8Array(src.length);
  for (let y = 0; y < h; y++) {
    const r = y * w;
    for (let x = 0; x < w; x++) {
      const a = src[r + (x > 0 ? x - 1 : 0)];
      const c = src[r + (x < w - 1 ? x + 1 : x)];
      tmp[r + x] = (a + 2 * src[r + x] + c + 2) >> 2;
    }
  }
  for (let y = 0; y < h; y++) {
    const r = y * w;
    const up = (y > 0 ? y - 1 : 0) * w;
    const dn = (y < h - 1 ? y + 1 : y) * w;
    for (let x = 0; x < w; x++) dst[r + x] = (tmp[up + x] + 2 * tmp[r + x] + tmp[dn + x] + 2) >> 2;
  }
  return dst;
}

/** Seuil d'Otsu + moyenne de la classe sombre (lo) et de la classe claire (hi). */
function otsu(gray) {
  const hist = new Float64Array(256);
  for (let i = 0; i < gray.length; i++) hist[gray[i]]++;
  let total = 0;
  for (let v = 0; v < 256; v++) total += v * hist[v];
  let cnt = 0;
  let sum = 0;
  let bestVar = -1;
  let res = { t: 127, lo: 64, hi: 191 };
  for (let v = 0; v < 255; v++) {
    cnt += hist[v];
    sum += v * hist[v];
    const rest = gray.length - cnt;
    if (!cnt || !rest) continue;
    const m0 = sum / cnt;
    const m1 = (total - sum) / rest;
    const between = cnt * rest * (m0 - m1) * (m0 - m1);
    if (between > bestVar) {
      bestVar = between;
      res = { t: v, lo: m0, hi: m1 };
    }
  }
  return res;
}

/**
 * Les 2 plus grandes zones d'un seul tenant, plus claires (bright) ou plus
 * sombres que le seuil : [{label, area}]. Dans labels : -1 = hors zone.
 */
function largestRegions({ w, h, pw, gray, labels, stack }, thr, bright) {
  labels.fill(-1);
  for (let y = 0, g = 0; y < h; y++) {
    for (let x = 0, i = (y + 1) * pw + 1; x < w; x++, i++, g++) if (gray[g] > thr === bright) labels[i] = 0;
  }
  const min = w * h * MIN_AREA * 0.5;
  const found = [];
  let label = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0, start = (y + 1) * pw + 1; x < w; x++, start++) {
      if (labels[start] !== 0) continue;
      label++;
      let area = 0;
      let top = 0;
      stack[top++] = start;
      labels[start] = label;
      while (top) {
        const i = stack[--top];
        area++;
        if (labels[i - 1] === 0) (labels[i - 1] = label), (stack[top++] = i - 1);
        if (labels[i + 1] === 0) (labels[i + 1] = label), (stack[top++] = i + 1);
        if (labels[i - pw] === 0) (labels[i - pw] = label), (stack[top++] = i - pw);
        if (labels[i + pw] === 0) (labels[i + pw] = label), (stack[top++] = i + pw);
      }
      if (area >= min) found.push({ label, area });
    }
  }
  return found.sort((a, b) => b.area - a.area).slice(0, 2);
}

/** Quadrilatère d'une zone + note de confiance (ou null si la zone ne convient pas). */
function quadOfRegion(work, region) {
  const { w, h, pw, labels, stack, outside, bx, by } = work;
  const n = w * h;
  const L = region.label;

  // Les trous sont bouchés (os clairs dans un film sombre, texte sur une feuille) :
  // tout ce qui n'est pas relié au bord de la photo fait partie de la zone.
  outside.fill(0);
  for (let x = 0; x < pw; x++) outside[x] = outside[(h + 1) * pw + x] = 1; // marge
  for (let y = 0; y < h + 2; y++) outside[y * pw] = outside[y * pw + pw - 1] = 1;
  let top = 0;
  let outCount = 0;
  const seed = (i) => {
    if (labels[i] !== L && !outside[i]) (outside[i] = 1), (stack[top++] = i), outCount++;
  };
  for (let x = 1; x <= w; x++) seed(pw + x), seed(h * pw + x);
  for (let y = 1; y <= h; y++) seed(y * pw + 1), seed(y * pw + w);
  while (top) {
    const i = stack[--top];
    let j = i - 1;
    if (labels[j] !== L && !outside[j]) (outside[j] = 1), (stack[top++] = j), outCount++;
    j = i + 1;
    if (labels[j] !== L && !outside[j]) (outside[j] = 1), (stack[top++] = j), outCount++;
    j = i - pw;
    if (labels[j] !== L && !outside[j]) (outside[j] = 1), (stack[top++] = j), outCount++;
    j = i + pw;
    if (labels[j] !== L && !outside[j]) (outside[j] = 1), (stack[top++] = j), outCount++;
  }
  const area = n - outCount;
  if (area < n * MIN_AREA || area > n * MAX_AREA) return null;

  // Pixels du contour (centre du pixel), ligne après ligne
  let count = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0, i = (y + 1) * pw + 1; x < w; x++, i++) {
      if (outside[i] || !(outside[i - 1] | outside[i + 1] | outside[i - pw] | outside[i + pw])) continue;
      bx[count] = x + 0.5;
      by[count++] = y + 0.5;
    }
  }
  const border = { x: bx, y: by, count };
  const hull = simplifyHull(convexHull(border), HULL_MAX);
  if (hull.length < 4) return null;
  let quad = orderCorners(largestQuad(hull));
  quad = refineSides(quad, border);
  quad = refineSides(quad, border);
  quad = quad.map((p) => ({ x: clamp(p.x, 0, w), y: clamp(p.y, 0, h) }));

  const qArea = polygonArea(quad);
  if (qArea < n * MIN_AREA || !isConvex(quad)) return null;
  const fit = Math.min(area, qArea) / Math.max(area, qArea); // la zone remplit-elle son quadrilatère ?
  const frac = qArea / n;
  const size = clamp((frac - 0.12) / 0.08, 0, 1) * clamp((0.995 - frac) / 0.045, 0, 1);
  const confidence = edgeScore(work, quad) * fit * fit * size * shapeScore(quad);
  return { quad, confidence };
}

/** Enveloppe convexe (chaîne monotone d'Andrew ; les points arrivent déjà triés par ligne). */
function convexHull({ x, y, count }) {
  const hx = new Float32Array(count + 1);
  const hy = new Float32Array(count + 1);
  let m = 0;
  const push = (i, floor) => {
    while (m >= floor && (hx[m - 1] - hx[m - 2]) * (y[i] - hy[m - 2]) - (hy[m - 1] - hy[m - 2]) * (x[i] - hx[m - 2]) <= 0) m--;
    hx[m] = x[i];
    hy[m++] = y[i];
  };
  for (let i = 0; i < count; i++) push(i, 2);
  const floor = m + 1;
  for (let i = count - 2; i >= 0; i--) push(i, floor);
  const hull = [];
  for (let i = 0; i < m - 1; i++) hull.push({ x: hx[i], y: hy[i] });
  return hull;
}

/** Retire un à un les sommets qui comptent le moins (plus petit triangle). */
function simplifyHull(hull, max) {
  const pts = hull.slice();
  while (pts.length > max) {
    let worst = 0;
    let small = Infinity;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[(i + pts.length - 1) % pts.length];
      const b = pts[i];
      const c = pts[(i + 1) % pts.length];
      const tri = Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
      if (tri < small) (small = tri), (worst = i);
    }
    pts.splice(worst, 1);
  }
  return pts;
}

function polygonArea(pts) {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    s += a.x * b.y - b.x * a.y;
  }
  return Math.abs(s) / 2;
}

/** Les 4 sommets de l'enveloppe qui donnent le plus grand quadrilatère. */
function largestQuad(hull) {
  const m = hull.length;
  let best = null;
  let bestArea = -1;
  for (let a = 0; a < m - 3; a++) {
    for (let b = a + 1; b < m - 2; b++) {
      for (let c = b + 1; c < m - 1; c++) {
        const ex = hull[a].x - hull[c].x;
        const ey = hull[a].y - hull[c].y;
        for (let d = c + 1; d < m; d++) {
          const s = Math.abs(ex * (hull[b].y - hull[d].y) - ey * (hull[b].x - hull[d].x));
          if (s > bestArea) (bestArea = s), (best = [hull[a], hull[b], hull[c], hull[d]]);
        }
      }
    }
  }
  return best;
}

/** Range 4 points dans l'ordre haut-gauche, haut-droit, bas-droit, bas-gauche. */
export function orderCorners(pts) {
  const cx = (pts[0].x + pts[1].x + pts[2].x + pts[3].x) / 4;
  const cy = (pts[0].y + pts[1].y + pts[2].y + pts[3].y) / 4;
  // sens des aiguilles d'une montre (l'axe y descend)
  const ring = pts.slice().sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
  const xs = ring.map((p) => p.x);
  const ys = ring.map((p) => p.y);
  const box = [
    { x: Math.min(...xs), y: Math.min(...ys) },
    { x: Math.max(...xs), y: Math.min(...ys) },
    { x: Math.max(...xs), y: Math.max(...ys) },
    { x: Math.min(...xs), y: Math.max(...ys) },
  ];
  // départ : la rotation qui colle le mieux aux 4 coins du rectangle englobant
  let best = 0;
  let bestSum = Infinity;
  for (let r = 0; r < 4; r++) {
    let sum = 0;
    for (let i = 0; i < 4; i++) sum += dist(ring[(i + r) % 4], box[i]);
    if (sum < bestSum) (bestSum = sum), (best = r);
  }
  return [0, 1, 2, 3].map((i) => ({ x: ring[(i + best) % 4].x, y: ring[(i + best) % 4].y }));
}

function isConvex(q) {
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const a = q[i];
    const b = q[(i + 1) % 4];
    const c = q[(i + 2) % 4];
    const z = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    if (Math.abs(z) < 1e-6) return false;
    if (sign && Math.sign(z) !== sign) return false;
    sign = Math.sign(z);
  }
  return true;
}

/**
 * Affine les 4 côtés : une droite est ajustée sur les pixels du contour
 * proches de chaque côté, puis les coins sont les croisements des droites.
 */
function refineSides(quad, border) {
  const lines = [];
  for (let s = 0; s < 4; s++) {
    const a = quad[s];
    const b = quad[(s + 1) % 4];
    const len = dist(a, b);
    if (len < 4) return quad;
    const ux = (b.x - a.x) / len;
    const uy = (b.y - a.y) / len;
    const tol = 2 + 0.03 * len;
    let cnt = 0;
    let sx = 0;
    let sy = 0;
    let sxx = 0;
    let syy = 0;
    let sxy = 0;
    for (let i = 0; i < border.count; i++) {
      const px = border.x[i];
      const py = border.y[i];
      const dx = px - a.x;
      const dy = py - a.y;
      const along = dx * ux + dy * uy;
      if (along < 0.1 * len || along > 0.9 * len) continue; // les coins arrondis ne comptent pas
      if (Math.abs(dx * uy - dy * ux) > tol) continue;
      cnt++;
      sx += px;
      sy += py;
      sxx += px * px;
      syy += py * py;
      sxy += px * py;
    }
    if (cnt < 6) {
      lines.push({ x: a.x, y: a.y, dx: ux, dy: uy });
      continue;
    }
    const mx = sx / cnt;
    const my = sy / cnt;
    const angle = 0.5 * Math.atan2(2 * (sxy / cnt - mx * my), sxx / cnt - mx * mx - (syy / cnt - my * my));
    lines.push({ x: mx, y: my, dx: Math.cos(angle), dy: Math.sin(angle) });
  }
  const out = [];
  for (let s = 0; s < 4; s++) {
    const l1 = lines[(s + 3) % 4]; // côté qui arrive au coin s
    const l2 = lines[s]; // côté qui en part
    const den = l1.dx * l2.dy - l1.dy * l2.dx;
    if (Math.abs(den) < 1e-6) return quad;
    const k = ((l2.x - l1.x) * l2.dy - (l2.y - l1.y) * l2.dx) / den;
    const p = { x: l1.x + k * l1.dx, y: l1.y + k * l1.dy };
    if (!isFinite(p.x) || !isFinite(p.y) || dist(p, quad[s]) > 20) return quad; // droite aberrante
    out.push(p);
  }
  return out;
}

/**
 * Netteté des bords : différence de gris entre l'intérieur et l'extérieur,
 * le long de chaque côté (0 = aucun bord visible, 1 = bords francs partout).
 * Un côté collé au bord de la photo ne compte pour rien.
 */
function edgeScore({ w, h, gray }, quad) {
  const cx = (quad[0].x + quad[1].x + quad[2].x + quad[3].x) / 4;
  const cy = (quad[0].y + quad[1].y + quad[2].y + quad[3].y) / 4;
  const at = (x, y) => gray[clamp(y | 0, 0, h - 1) * w + clamp(x | 0, 0, w - 1)];
  const D = 3; // pixels de part et d'autre du côté
  let total = 0;
  for (let s = 0; s < 4; s++) {
    const a = quad[s];
    const b = quad[(s + 1) % 4];
    const len = dist(a, b) || 1;
    let nx = (b.y - a.y) / len;
    let ny = -(b.x - a.x) / len;
    if ((a.x + b.x) / 2 - cx !== 0 || (a.y + b.y) / 2 - cy !== 0) {
      // normale tournée vers l'extérieur
      if (nx * ((a.x + b.x) / 2 - cx) + ny * ((a.y + b.y) / 2 - cy) < 0) (nx = -nx), (ny = -ny);
    }
    let sum = 0;
    let cnt = 0;
    const steps = 32;
    for (let i = 0; i < steps; i++) {
      const k = 0.08 + (0.84 * i) / (steps - 1);
      const x = a.x + (b.x - a.x) * k;
      const y = a.y + (b.y - a.y) * k;
      const ox = x + nx * D;
      const oy = y + ny * D;
      cnt++;
      if (ox < 0 || oy < 0 || ox >= w || oy >= h) continue; // hors de la photo : pas de bord visible
      sum += at(x - nx * D, y - ny * D) - at(ox, oy);
    }
    total += clamp(Math.abs(sum / cnt) / 28, 0, 1);
  }
  return total / 4;
}

/** Forme plausible : angles pas trop écrasés, côtés opposés comparables. */
function shapeScore(q) {
  let score = 1;
  for (let i = 0; i < 4; i++) {
    const p = q[(i + 3) % 4];
    const c = q[i];
    const n = q[(i + 1) % 4];
    const a1 = Math.atan2(p.y - c.y, p.x - c.x);
    const a2 = Math.atan2(n.y - c.y, n.x - c.x);
    let ang = Math.abs(a1 - a2) * (180 / Math.PI);
    if (ang > 180) ang = 360 - ang;
    score *= clamp(1 - (Math.abs(ang - 90) - 40) / 30, 0, 1); // 50° à 130° : parfait
  }
  const ratio = (a, b) => Math.min(a, b) / Math.max(a, b, 1e-6);
  score *= clamp(ratio(dist(q[0], q[1]), dist(q[3], q[2])) / 0.4, 0, 1);
  score *= clamp(ratio(dist(q[1], q[2]), dist(q[0], q[3])) / 0.4, 0, 1);
  return score;
}

// =====================================================================
// 2. Redressement (perspective) et recadrage
// =====================================================================

/**
 * Redresse la partie de l'image comprise entre 4 coins.
 * @param {ImageBitmap|HTMLImageElement|HTMLCanvasElement} source
 * @param {Array<{x:number,y:number}>} corners haut-gauche, haut-droit, bas-droit, bas-gauche (pixels de la source)
 * @param {number} maxSide côté le plus long de l'image rendue
 * @returns {HTMLCanvasElement}
 */
export function warpPerspective(source, corners, maxSide = 2000) {
  const { w: W, h: H } = sizeOf(source);
  const q = corners.map((p) => ({ x: clamp(p.x, 0, W), y: clamp(p.y, 0, H) }));

  // Taille rendue : moyenne des côtés opposés, sans jamais agrandir
  const wide = (dist(q[0], q[1]) + dist(q[3], q[2])) / 2;
  const tall = (dist(q[0], q[3]) + dist(q[1], q[2])) / 2;
  const k = Math.min(1, maxSide / Math.max(wide, tall, 1));
  const outW = Math.max(1, Math.round(wide * k));
  const outH = Math.max(1, Math.round(tall * k));

  // Copie de travail : seulement le rectangle qui contient les 4 coins,
  // réduit si la photo est bien plus grande que le résultat (mémoire).
  const x0 = Math.max(0, Math.floor(Math.min(q[0].x, q[1].x, q[2].x, q[3].x)));
  const y0 = Math.max(0, Math.floor(Math.min(q[0].y, q[1].y, q[2].y, q[3].y)));
  const x1 = Math.min(W, Math.ceil(Math.max(q[0].x, q[1].x, q[2].x, q[3].x)));
  const y1 = Math.min(H, Math.ceil(Math.max(q[0].y, q[1].y, q[2].y, q[3].y)));
  const bw = Math.max(1, x1 - x0);
  const bh = Math.max(1, y1 - y0);
  const s = Math.min(1, (Math.max(outW, outH) * 1.25) / Math.max(bw, bh));
  const sw = Math.max(2, Math.round(bw * s));
  const sh = Math.max(2, Math.round(bh * s));
  const work = document.createElement('canvas');
  work.width = sw;
  work.height = sh;
  const wctx = work.getContext('2d', { willReadFrequently: true });
  // Lissage simple : 5 fois plus rapide que "high" ; au-delà d'une réduction
  // de moitié (photos de 50 mégapixels), lissage moyen pour éviter le moiré.
  wctx.imageSmoothingQuality = s < 0.5 ? 'medium' : 'low';
  wctx.drawImage(source, x0, y0, bw, bh, 0, 0, sw, sh);
  const src = wctx.getImageData(0, 0, sw, sh).data;
  work.width = work.height = 0;

  // Homographie inverse : pixel rendu (u, v dans 0..1) -> pixel de la copie de travail
  const fx = sw / bw;
  const fy = sh / bh;
  const m = squareToQuad(q.map((p) => ({ x: (p.x - x0) * fx - 0.5, y: (p.y - y0) * fy - 0.5 })));

  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const octx = out.getContext('2d');
  // Lecture et écriture par pixels entiers de 32 bits (rouge et bleu traités
  // ensemble, vert à part) : 3 fois plus rapide qu'octet par octet.
  const src32 = new Uint32Array(src.buffer, src.byteOffset, sw * sh);
  const maxX = sw - 1.001; // le voisin de droite et celui du dessous existent toujours
  const maxY = sh - 1.001;
  const du = 1 / outW;
  const ax = m[0] * du;
  const ay = m[3] * du;
  const aw = m[6] * du;
  for (let top = 0; top < outH; top += STRIP) {
    const rows = Math.min(STRIP, outH - top);
    const strip = octx.createImageData(outW, rows);
    const dst32 = new Uint32Array(strip.data.buffer);
    let o = 0;
    for (let j = 0; j < rows; j++) {
      const v = (top + j + 0.5) / outH;
      let nx = m[1] * v + m[2] + m[0] * 0.5 * du;
      let ny = m[4] * v + m[5] + m[3] * 0.5 * du;
      let nw = m[7] * v + 1 + m[6] * 0.5 * du;
      for (let i = 0; i < outW; i++, o++) {
        const inv = 1 / nw;
        let x = nx * inv;
        let y = ny * inv;
        nx += ax;
        ny += ay;
        nw += aw;
        if (x < 0) x = 0;
        else if (x > maxX) x = maxX;
        if (y < 0) y = 0;
        else if (y > maxY) y = maxY;
        // interpolation entre les 4 pixels voisins (poids entiers sur 128)
        const xi = x | 0;
        const yi = y | 0;
        const tx = ((x - xi) * 128) | 0;
        const ty = ((y - yi) * 128) | 0;
        const ix = 128 - tx;
        const iy = 128 - ty;
        const p = yi * sw + xi;
        const c00 = src32[p];
        const c10 = src32[p + 1];
        const c01 = src32[p + sw];
        const c11 = src32[p + sw + 1];
        const rbT = (((c00 & 0xff00ff) * ix + (c10 & 0xff00ff) * tx) >>> 7) & 0xff00ff;
        const rbB = (((c01 & 0xff00ff) * ix + (c11 & 0xff00ff) * tx) >>> 7) & 0xff00ff;
        const gT = (((c00 & 0xff00) * ix + (c10 & 0xff00) * tx) >>> 7) & 0xff00;
        const gB = (((c01 & 0xff00) * ix + (c11 & 0xff00) * tx) >>> 7) & 0xff00;
        dst32[o] = 0xff000000 | (((rbT * iy + rbB * ty) >>> 7) & 0xff00ff) | (((gT * iy + gB * ty) >>> 7) & 0xff00);
      }
    }
    octx.putImageData(strip, 0, top);
  }
  return out;
}

/**
 * Homographie du carré unité vers un quadrilatère (formule de Heckbert).
 * x = (m0·u + m1·v + m2) / (m6·u + m7·v + 1) ; y = (m3·u + m4·v + m5) / (idem)
 */
function squareToQuad(q) {
  const m = new Float64Array(8);
  const dx1 = q[1].x - q[2].x;
  const dx2 = q[3].x - q[2].x;
  const dy1 = q[1].y - q[2].y;
  const dy2 = q[3].y - q[2].y;
  const sx = q[0].x - q[1].x + q[2].x - q[3].x;
  const sy = q[0].y - q[1].y + q[2].y - q[3].y;
  const den = dx1 * dy2 - dx2 * dy1;
  const g = den ? (sx * dy2 - dx2 * sy) / den : 0;
  const hh = den ? (dx1 * sy - sx * dy1) / den : 0;
  m[0] = q[1].x - q[0].x + g * q[1].x;
  m[1] = q[3].x - q[0].x + hh * q[3].x;
  m[2] = q[0].x;
  m[3] = q[1].y - q[0].y + g * q[1].y;
  m[4] = q[3].y - q[0].y + hh * q[3].y;
  m[5] = q[0].y;
  m[6] = g;
  m[7] = hh;
  return m;
}

// =====================================================================
// 3. Contraste renforcé
// =====================================================================

/**
 * Étire les niveaux (du plus sombre au plus clair réellement présents) et
 * accentue un peu les tons moyens. La même courbe sert pour le rouge, le
 * vert et le bleu : les couleurs restent les mêmes.
 * @param {HTMLCanvasElement} canvas modifié sur place
 * @returns {HTMLCanvasElement}
 */
export function enhanceContrast(canvas) {
  const { width: w, height: h } = canvas;
  if (!w || !h) return canvas;
  const lut = contrastCurve(canvas);
  const ctx = canvas.getContext('2d');
  for (let top = 0; top < h; top += STRIP) {
    const rows = Math.min(STRIP, h - top);
    const strip = ctx.getImageData(0, top, w, rows);
    const px = strip.data;
    for (let p = 0; p < px.length; p += 4) {
      px[p] = lut[px[p]];
      px[p + 1] = lut[px[p + 1]];
      px[p + 2] = lut[px[p + 2]];
    }
    ctx.putImageData(strip, 0, top);
  }
  return canvas;
}

/** Courbe 0-255 -> 0-255, calculée sur une copie réduite de l'image. */
function contrastCurve(canvas) {
  const k = Math.min(1, DETECT_SIDE / Math.max(canvas.width, canvas.height));
  const w = Math.max(1, Math.round(canvas.width * k));
  const h = Math.max(1, Math.round(canvas.height * k));
  const gray = grayscale(canvas, w, h);
  const hist = new Uint32Array(256);
  for (let i = 0; i < gray.length; i++) hist[gray[i]]++;
  // on ignore 1 % des pixels à chaque bout (reflets, poussières)
  const cut = gray.length * 0.01;
  let lo = 0;
  let hi = 255;
  for (let acc = 0; lo < 255 && (acc += hist[lo]) < cut; lo++);
  for (let acc = 0; hi > 0 && (acc += hist[hi]) < cut; hi--);
  if (hi - lo < 85) {
    // image très terne : on n'étire pas plus de 3 fois (sinon le grain ressort)
    const mid = (hi + lo) / 2;
    lo = Math.max(0, Math.round(mid - 42.5));
    hi = Math.min(255, Math.round(mid + 42.5));
  }
  const lut = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v++) {
    const x = clamp((v - lo) / (hi - lo), 0, 1);
    const curve = x * x * (3 - 2 * x); // courbe en S
    lut[v] = Math.round(255 * (x + 0.35 * (curve - x)));
  }
  return lut;
}
