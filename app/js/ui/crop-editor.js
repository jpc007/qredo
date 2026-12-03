// =====================================================================
// QREDO - Cadrage d'un document après la photo
// ---------------------------------------------------------------------
// La photo s'affiche en plein écran avec un cadre vert PROPOSÉ autour de
// la partie utile (radio, ECG, feuille…). L'utilisateur déplace les
// 4 coins avec le doigt (grosses poignées, loupe pendant le geste), puis :
//   ✓ Valider le cadrage        -> image redressée et recadrée (JPEG)
//   🔲 Garder la photo entière  -> la photo d'origine, telle quelle
//   ✕ Annuler (ou "Retour")     -> rien (null)
// "◐ Contraste renforcé" s'applique au moment de valider.
//
// Petits téléphones : l'écran ne montre qu'une copie réduite (1200 px) ;
// la photo complète n'est relue qu'une fois, pour le redressement.
// Rien ne sort du téléphone.
// =====================================================================

import { detectFrame, enhanceContrast, warpPerspective } from '../core/frame-detect.js';
import { t } from '../i18n/i18n.js';

const PREVIEW_SIDE = 1200; // côté max de la copie affichée
const OUTPUT_SIDE = 2000; // côté max de l'image rendue
const PAD = 26; // marge autour de l'image : une poignée posée sur le bord reste saisissable
const GRAB = 60; // un appui à moins de 60 px attrape la poignée la plus proche
const MIN_SIDE = 44; // les coins ne se rapprochent pas à moins de 44 px (écran)
const LOUPE = 124; // taille de la loupe (px écran)
const LOUPE_ZOOM = 2.5;
const SVG = 'http://www.w3.org/2000/svg';

/** Ouvre une image en tenant compte de l'orientation de la photo. */
async function decode(blob) {
  try {
    return await createImageBitmap(blob, { imageOrientation: 'from-image' });
  } catch {
    // Anciens navigateurs : passage par une balise <img>
    const url = URL.createObjectURL(blob);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }
}

function el(tag, className, text) {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text) e.textContent = text;
  return e;
}
function button(id, className, text) {
  const b = el('button', `crop-btn ${className}`, text);
  b.type = 'button';
  b.id = id;
  return b;
}
function svgEl(tag, className) {
  const e = document.createElementNS(SVG, tag);
  e.setAttribute('class', className);
  return e;
}
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

/**
 * Propose de cadrer une photo de document.
 * @param {Blob} blob photo (appareil photo ou fichier)
 * @returns {Promise<Blob|null>} JPEG recadré et redressé ; le blob d'origine
 *   ("Garder la photo entière" ou image illisible) ; null si annulé
 */
export async function openCropEditor(blob) {
  let image;
  try {
    image = await decode(blob);
  } catch {
    return blob; // image illisible ici : la suite du parcours s'en occupera
  }
  const fullW = image.naturalWidth || image.width;
  const fullH = image.naturalHeight || image.height;
  if (!fullW || !fullH) return blob;

  // ---------------- Copie réduite pour l'écran ----------------
  const k = Math.min(1, PREVIEW_SIDE / Math.max(fullW, fullH));
  const preview = el('canvas', 'crop-canvas');
  preview.width = Math.max(1, Math.round(fullW * k));
  preview.height = Math.max(1, Math.round(fullH * k));
  const pctx = preview.getContext('2d');
  pctx.imageSmoothingQuality = 'high';
  pctx.drawImage(image, 0, 0, preview.width, preview.height);

  // Cadre proposé (coins rangés en fractions 0..1 de l'image)
  const found = detectFrame(preview);
  const toUnit = (list, w, h) => list.map((p) => ({ x: p.x / w, y: p.y / h }));
  const pts = toUnit(found.corners, preview.width, preview.height);

  // ------------------------ Construction ------------------------
  const root = el('div', 'overlay crop-overlay');
  root.tabIndex = -1;
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', t('crop.title'));
  const hint = el('p', 'crop-hint', t(found.fallback ? 'crop.hintManual' : 'crop.hintFound'));
  hint.setAttribute('aria-live', 'polite');

  const stage = el('div', 'crop-stage');
  const svg = svgEl('svg', 'crop-svg');
  svg.setAttribute('aria-hidden', 'true');
  const shade = svgEl('path', 'crop-shade');
  const outline = svgEl('polygon', 'crop-quad');
  svg.append(shade, outline);
  const handles = pts.map(() => {
    const g = svgEl('g', 'crop-handle');
    const ring = svgEl('circle', 'crop-handle__ring');
    ring.setAttribute('r', 17);
    const dot = svgEl('circle', 'crop-handle__dot');
    dot.setAttribute('r', 4);
    g.append(ring, dot);
    svg.append(g);
    return g;
  });
  const loupe = el('canvas', 'crop-loupe');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  loupe.width = loupe.height = Math.round(LOUPE * dpr);
  loupe.hidden = true;
  const busyBox = el('div', 'crop-busy', t('crop.working'));
  busyBox.hidden = true;
  stage.append(preview, svg, loupe, busyBox);

  const actions = el('div', 'crop-actions');
  const toggle = el('label', 'crop-toggle');
  const check = el('input');
  check.type = 'checkbox';
  check.id = 'crop-contrast';
  toggle.append(check, el('span', 'crop-toggle__box'), el('span', 'crop-toggle__text', t('crop.contrast')));
  const ok = button('btn-crop-ok', 'crop-btn--primary', t('crop.validate'));
  const row = el('div', 'crop-row');
  const full = button('btn-crop-full', '', t('crop.keepFull'));
  const cancel = button('btn-crop-cancel', '', t('crop.cancel'));
  row.append(full, cancel);
  actions.append(toggle, ok, row);
  root.append(hint, stage, actions);

  // ------------------------- Affichage -------------------------
  let box = { x: 0, y: 0, w: 1, h: 1 }; // place de l'image dans la zone (px écran)
  const toScreen = (p) => ({ x: box.x + p.x * box.w, y: box.y + p.y * box.h });

  function layout() {
    const sw = stage.clientWidth;
    const sh = stage.clientHeight;
    if (!sw || !sh) return;
    const scale = Math.min((sw - 2 * PAD) / preview.width, (sh - 2 * PAD) / preview.height);
    box.w = Math.max(1, preview.width * scale);
    box.h = Math.max(1, preview.height * scale);
    box.x = (sw - box.w) / 2;
    box.y = (sh - box.h) / 2;
    Object.assign(preview.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px` });
    svg.setAttribute('viewBox', `0 0 ${sw} ${sh}`);
    render();
  }

  function render() {
    const s = pts.map(toScreen);
    const quad = s.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    // voile sombre sur tout ce qui est hors du cadre
    shade.setAttribute('d', `M${box.x},${box.y}h${box.w}v${box.h}h${-box.w}z M${quad.replace(/ /g, ' L')}z`);
    outline.setAttribute('points', quad);
    s.forEach((p, i) => handles[i].setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`));
  }

  // --------------------------- Loupe ---------------------------
  const lctx = loupe.getContext('2d');
  function showLoupe(i, finger) {
    const p = pts[i];
    // en haut à gauche, sauf si le doigt s'y trouve
    const left = !(finger.x < LOUPE + 40 && finger.y < LOUPE + 40);
    loupe.classList.toggle('crop-loupe--right', !left);
    loupe.hidden = false;
    const size = loupe.width;
    const span = ((LOUPE / LOUPE_ZOOM) * preview.width) / box.w; // pixels de la copie montrés
    const sx = p.x * preview.width - span / 2;
    const sy = p.y * preview.height - span / 2;
    lctx.fillStyle = '#000';
    lctx.fillRect(0, 0, size, size);
    // partie visible seulement (près d'un bord, le reste demeure noir)
    const x0 = Math.max(0, sx);
    const y0 = Math.max(0, sy);
    const x1 = Math.min(preview.width, sx + span);
    const y1 = Math.min(preview.height, sy + span);
    if (x1 > x0 && y1 > y0) {
      const f = size / span;
      lctx.drawImage(preview, x0, y0, x1 - x0, y1 - y0, (x0 - sx) * f, (y0 - sy) * f, (x1 - x0) * f, (y1 - y0) * f);
    }
    // les deux côtés du cadre qui partent de ce coin, et une croix au centre
    const f = size / span;
    const at = (q) => [(q.x * preview.width - sx) * f, (q.y * preview.height - sy) * f];
    lctx.lineWidth = 2 * dpr;
    lctx.strokeStyle = '#3ddc5a';
    lctx.beginPath();
    lctx.moveTo(...at(pts[(i + 3) % 4]));
    lctx.lineTo(...at(p));
    lctx.lineTo(...at(pts[(i + 1) % 4]));
    lctx.stroke();
    const c = size / 2;
    const arm = 9 * dpr;
    lctx.strokeStyle = '#fff';
    lctx.beginPath();
    lctx.moveTo(c - arm, c);
    lctx.lineTo(c + arm, c);
    lctx.moveTo(c, c - arm);
    lctx.lineTo(c, c + arm);
    lctx.stroke();
  }

  // ---------------------- Déplacer les coins ----------------------
  let drag = null; // { id, i, dx, dy }
  const local = (e) => {
    const r = stage.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  /** Le cadre reste un vrai quadrilatère : pas de croisement, pas de coins collés. */
  function acceptable(list) {
    const s = list.map(toScreen);
    for (let i = 0; i < 4; i++) {
      const a = s[i];
      const b = s[(i + 1) % 4];
      const c = s[(i + 2) % 4];
      if (Math.hypot(b.x - a.x, b.y - a.y) < MIN_SIDE) return false;
      if ((b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x) <= 0) return false;
    }
    return true;
  }

  stage.addEventListener('pointerdown', (e) => {
    if (drag || busy || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const f = local(e);
    let best = -1;
    let bestD = GRAB;
    pts.map(toScreen).forEach((p, i) => {
      const d = Math.hypot(p.x - f.x, p.y - f.y);
      if (d < bestD) (bestD = d), (best = i);
    });
    if (best < 0) return;
    e.preventDefault();
    const p = toScreen(pts[best]);
    drag = { id: e.pointerId, i: best, dx: p.x - f.x, dy: p.y - f.y };
    try {
      stage.setPointerCapture(e.pointerId);
    } catch {
      /* pointeur déjà relâché */
    }
    handles[best].classList.add('is-active');
    showLoupe(best, f);
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    e.preventDefault();
    const f = local(e);
    const next = {
      x: Math.min(1, Math.max(0, (f.x + drag.dx - box.x) / box.w)),
      y: Math.min(1, Math.max(0, (f.y + drag.dy - box.y) / box.h)),
    };
    const trial = pts.map((p, i) => (i === drag.i ? next : p));
    if (!acceptable(trial)) return;
    pts[drag.i] = next;
    render();
    showLoupe(drag.i, f);
  });
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    handles[drag.i].classList.remove('is-active');
    drag = null;
    loupe.hidden = true;
  };
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) stage.addEventListener(ev, endDrag);
  stage.addEventListener('contextmenu', (e) => e.preventDefault()); // pas de menu sur appui long
  // Le navigateur ne doit voir ici ni défilement ni "lancer" : sinon, après un geste
  // vif sur l'image, il avale l'appui suivant (le bouton Valider ne répondrait pas).
  for (const ev of ['touchstart', 'touchmove']) stage.addEventListener(ev, (e) => e.preventDefault(), { passive: false });

  // ---------------------- Boutons, fermeture ----------------------
  let busy = false;
  let finish;
  const result = new Promise((r) => (finish = r));

  function close(value) {
    window.removeEventListener('resize', layout);
    document.removeEventListener('keydown', onKey, true);
    observer?.disconnect();
    root.remove();
    // libère la mémoire tout de suite (petits téléphones)
    preview.width = preview.height = 0;
    loupe.width = loupe.height = 0;
    image.close?.();
    finish(value);
  }

  function setBusy(on) {
    busy = on;
    busyBox.hidden = !on;
    for (const b of [ok, full, check]) b.disabled = on;
  }

  async function validate() {
    if (busy) return;
    setBusy(true);
    await nextFrame(); // laisse le temps d'afficher "Préparation…"
    try {
      const corners = pts.map((p) => ({ x: p.x * fullW, y: p.y * fullH }));
      const out = warpPerspective(image, corners, OUTPUT_SIDE);
      if (check.checked) enhanceContrast(out);
      const jpeg = await new Promise((r) => out.toBlob(r, 'image/jpeg', 0.9));
      out.width = out.height = 0;
      if (!jpeg) throw new Error('jpeg');
      if (root.isConnected) close(jpeg);
    } catch {
      // Trop lourd pour ce téléphone ? On reste là : "Garder la photo entière" marche toujours.
      if (!root.isConnected) return;
      setBusy(false);
      hint.textContent = t('crop.error');
      hint.classList.add('crop-hint--error');
    }
  }

  function onKey(e) {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    close(null);
  }

  ok.addEventListener('click', validate);
  full.addEventListener('click', () => !busy && close(blob));
  cancel.addEventListener('click', () => close(null));
  document.addEventListener('keydown', onKey, true);
  window.addEventListener('resize', layout);
  const observer = window.ResizeObserver ? new ResizeObserver(layout) : null;

  document.body.append(root);
  observer?.observe(stage);
  layout();
  root.focus({ preventScroll: true }); // le lecteur d'écran annonce la fenêtre ; Tab mène aux boutons
  return result;
}
