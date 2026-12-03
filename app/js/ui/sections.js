// =====================================================================
// QREDO - Rubriques repliables + liseré latéral de raccourcis
// ---------------------------------------------------------------------
// 1. RUBRIQUES REPLIABLES : un appui sur le titre ouvre / ferme la
//    rubrique. Fermée, elle tient sur une ligne avec un résumé
//    (« ✓ 3 » ou « vide »). L'état est mémorisé.
// 2. LISERÉ LATÉRAL (côté droit, en filigrane) : une icône par rubrique,
//    comme l'index A–Z des Contacts. Toucher = aller à la rubrique ;
//    glisser le doigt = une grande bulle montre le nom, petite vibration,
//    on lâche = on y est.
//    - largeur proportionnelle à l'écran, JAMAIS plus de 14 % ;
//    - icônes dimensionnées selon la hauteur disponible (tous écrans) ;
//    - très peu de calcul : un IntersectionObserver pour la rubrique
//      en cours, rien à chaque image de défilement ;
//    - décalé du bord : ne déclenche pas le geste « Retour » d'Android.
// =====================================================================

import { onLanguageChange, t } from '../i18n/i18n.js';

const STATE_KEY = 'qredo.sections.v1';
const DEFAULT_OPEN = ['identity', 'allergies']; // ouvertes à la première visite
const MAX_RAIL_RATIO = 0.14; // le liseré ne prend jamais plus de 14 % de la largeur
const ICON_RE = /^(\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic}|\p{Emoji_Modifier})*)\s*/u;

const $ = (id) => document.getElementById(id);
let sections = []; // { id, key, card, head, body, summary, collapsible, icon, label, railBtn }
let rail = null;
let bubble = null;

/** Clé courte d'une rubrique, tirée de son titre : "identity.title" -> "identity". */
function keyOf(card, i) {
  const h2 = card.querySelector('h2');
  return (h2?.dataset.i18n || `section${i}`).replace(/\.title$/, '').replace(/[^\w-]/g, '-');
}

function readState() {
  try {
    return JSON.parse(localStorage.getItem(STATE_KEY) || 'null');
  } catch {
    return null;
  }
}
function saveState() {
  const st = {};
  for (const s of sections) if (s.collapsible) st[s.key] = !s.body.hidden;
  localStorage.setItem(STATE_KEY, JSON.stringify(st));
}

/** Icône (emoji de tête du titre) et libellé, dans la langue courante. */
function labelOf(s) {
  const text = s.card.querySelector('h2')?.textContent.trim() || '';
  const m = ICON_RE.exec(text);
  return { icon: m ? m[1] : s.fallbackIcon || '•', label: m ? text.slice(m[0].length) : text };
}

// ------------------------- Rubriques repliables -------------------------
function makeCollapsible(s, open) {
  const { card } = s;
  const h2 = card.querySelector('h2');
  const head = document.createElement('div');
  head.className = 'card__head';
  const summary = document.createElement('span');
  summary.className = 'card__summary';
  const chevron = document.createElement('span');
  chevron.className = 'card__chevron';
  chevron.setAttribute('aria-hidden', 'true');
  const body = document.createElement('div');
  body.className = 'card__body';
  // Tout ce qui suit le titre passe dans le corps (les écouteurs restent attachés)
  while (h2.nextSibling) body.append(h2.nextSibling);
  head.append(h2, summary, chevron);
  card.append(head, body);
  card.classList.add('card--collapsible');
  h2.setAttribute('role', 'button');
  h2.tabIndex = 0;
  const toggle = () => setOpen(s, body.hidden, true);
  head.addEventListener('click', toggle);
  h2.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggle();
    }
  });
  Object.assign(s, { head, body, summary, h2 });
  setOpen(s, open, false);
}

function setOpen(s, open, remember) {
  if (!s.collapsible) return;
  s.body.hidden = !open;
  s.card.classList.toggle('is-collapsed', !open);
  s.h2.setAttribute('aria-expanded', String(open));
  if (remember) saveState();
}

/** Nombre d'informations remplies dans une rubrique (pour le résumé). */
function filledCount(s) {
  if (s.key === 'docs') return s.card.querySelectorAll('.doc-thumb').length;
  let n = 0;
  for (const el of s.body.querySelectorAll('input, select, textarea')) {
    if (el.closest('.dspin') || el.hasAttribute('data-no-count')) continue; // cases internes (date, code ORPHA…)
    if (el.type === 'checkbox') n += el.checked ? 1 : 0;
    else if (el.type === 'file' || el.type === 'button') continue;
    else if (String(el.value || '').trim()) n++;
  }
  return n;
}

/** Met à jour les résumés (« ✓ 3 » / « vide ») des rubriques. */
export function refreshSections() {
  for (const s of sections) {
    if (!s.collapsible) continue;
    const n = filledCount(s);
    s.summary.textContent = n ? `✓ ${n}` : t('sections.empty');
    s.summary.classList.toggle('is-empty', !n);
  }
}

/** Ouvre toutes les rubriques ou les ferme toutes. */
function setAll(open) {
  for (const s of sections) setOpen(s, open, false);
  saveState();
}

// ----------------------------- Liseré -----------------------------
function buildRail() {
  rail = document.createElement('nav');
  rail.className = 'rail';
  rail.setAttribute('aria-label', t('sections.rail'));
  bubble = document.createElement('div');
  bubble.className = 'rail-bubble';
  bubble.hidden = true;
  for (const s of sections) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'rail__item';
    b.tabIndex = -1; // au clavier, on navigue dans la page elle-même
    s.railBtn = b;
    rail.append(b);
  }
  document.body.append(rail, bubble);
  renderLabels();

  // Toucher / glisser le long du liseré
  let current = -1;
  let dragging = false;
  const indexAt = (y) => {
    const r = rail.getBoundingClientRect();
    return Math.max(0, Math.min(sections.length - 1, Math.floor(((y - r.top) / r.height) * sections.length)));
  };
  const showBubble = (i, y) => {
    if (i !== current) {
      current = i;
      navigator.vibrate?.(8); // petite vibration (Android)
      const s = sections[i];
      bubble.textContent = `${s.icon} ${s.label}`;
      rail.querySelectorAll('.is-target').forEach((el) => el.classList.remove('is-target'));
      s.railBtn.classList.add('is-target');
    }
    bubble.style.top = `${y}px`;
    bubble.hidden = false;
  };
  rail.addEventListener('pointerdown', (e) => {
    dragging = true;
    current = -1;
    rail.setPointerCapture(e.pointerId);
    rail.classList.add('is-awake', 'is-touching');
    showBubble(indexAt(e.clientY), e.clientY);
  });
  rail.addEventListener('pointermove', (e) => {
    if (dragging) showBubble(indexAt(e.clientY), e.clientY);
  });
  const end = (go) => {
    if (!dragging) return;
    dragging = false;
    bubble.hidden = true;
    rail.classList.remove('is-touching');
    rail.querySelectorAll('.is-target').forEach((el) => el.classList.remove('is-target'));
    if (go && current >= 0) goTo(sections[current]);
    sleepSoon();
  };
  rail.addEventListener('pointerup', () => end(true));
  rail.addEventListener('pointercancel', () => end(false));
  rail.addEventListener('contextmenu', (e) => e.preventDefault());
}

function renderLabels() {
  for (const s of sections) {
    Object.assign(s, labelOf(s));
    if (s.railBtn) {
      s.railBtn.textContent = s.icon;
      s.railBtn.setAttribute('aria-label', s.label);
    }
  }
  rail?.setAttribute('aria-label', t('sections.rail'));
  const all = $('sections-all');
  if (all) {
    all.querySelector('[data-open="1"]').textContent = t('sections.openAll');
    all.querySelector('[data-open="0"]').textContent = t('sections.closeAll');
  }
}

/** Aller à une rubrique : on l'ouvre et on l'amène sous la barre du haut. */
function goTo(s) {
  setOpen(s, true, true);
  s.card.scrollIntoView({ block: 'start' }); // saut immédiat : fluide même sur un petit téléphone
  s.card.classList.remove('is-flash');
  void s.card.offsetWidth; // relance l'animation
  s.card.classList.add('is-flash');
}

/** Dimensions du liseré selon l'écran (appelé au démarrage et quand l'écran change). */
function layoutRail() {
  if (!rail) return;
  const w = window.innerWidth;
  const h = window.visualViewport?.height || window.innerHeight;
  const top = (document.querySelector('.topbar')?.offsetHeight || 64) + 8;
  // Clavier ouvert (hauteur très réduite) : on cache le liseré
  const keyboard = h < (screen.height || h) * 0.55;
  const avail = h - top - 12;
  const railW = Math.round(Math.min(Math.max(30, w * 0.11), 52, w * MAX_RAIL_RATIO));
  const itemH = avail / sections.length;
  const font = Math.max(10, Math.min(itemH * 0.7, railW * 0.62, 26));
  const root = document.documentElement.style;
  root.setProperty('--rail-w', `${railW}px`);
  root.setProperty('--rail-top', `${top}px`);
  root.setProperty('--rail-font', `${font.toFixed(1)}px`);
  root.setProperty('--topbar-h', `${top - 8}px`);
  rail.hidden = keyboard || itemH < 12;
  document.body.classList.toggle('has-rail', !rail.hidden);
}

// Filigrane : discret au repos, bien visible quand on fait défiler ou qu'on le touche
let sleepTimer = null;
function sleepSoon() {
  clearTimeout(sleepTimer);
  sleepTimer = setTimeout(() => rail?.classList.remove('is-awake'), 1600);
}
function wake() {
  if (!rail || rail.classList.contains('is-awake')) {
    sleepSoon();
    return;
  }
  rail.classList.add('is-awake');
  sleepSoon();
}

/** Rubrique visible en ce moment : mise en évidence dans le liseré. */
function watchCurrent() {
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const s = sections.find((x) => x.card === e.target);
        rail.querySelectorAll('.is-current').forEach((el) => el.classList.remove('is-current'));
        s?.railBtn.classList.add('is-current');
      }
    },
    { rootMargin: '-30% 0px -60% 0px' }, // bande étroite vers le haut de l'écran
  );
  for (const s of sections) io.observe(s.card);
}

// ------------------------------ Démarrage ------------------------------
/**
 * @param {{form: HTMLElement, panelCards: HTMLElement[]}} opts
 *   panelCards : cartes du panneau (QR, fond d'écran…) ajoutées au liseré, non repliables
 */
export function setupSections({ form, panelCards = [] }) {
  const saved = readState();
  const formCards = [...form.querySelectorAll(':scope > .card')];
  sections = [
    ...formCards.map((card, i) => ({ card, key: keyOf(card, i), collapsible: true })),
    ...panelCards.filter(Boolean).map((card, i) => ({ card, key: keyOf(card, 100 + i), collapsible: false })),
  ];
  for (const s of sections) {
    s.card.id ||= `sec-${s.key}`;
    if (s.key === 'qr') s.fallbackIcon = '🔳';
    if (s.collapsible) makeCollapsible(s, saved ? !!saved[s.key] : DEFAULT_OPEN.includes(s.key));
  }

  // « Tout déplier / Tout replier » au-dessus des rubriques
  const all = document.createElement('div');
  all.id = 'sections-all';
  all.className = 'sections-all';
  for (const open of [1, 0]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn btn--small';
    b.dataset.open = String(open);
    b.addEventListener('click', () => setAll(!!open));
    all.append(b);
  }
  formCards[0]?.before(all);

  buildRail();
  layoutRail();
  watchCurrent();
  refreshSections();

  // Résumés tenus à jour (sans recalcul à chaque frappe)
  let summaryTimer = null;
  const later = () => {
    clearTimeout(summaryTimer);
    summaryTimer = setTimeout(refreshSections, 400);
  };
  form.addEventListener('input', later);
  form.addEventListener('change', later);
  form.addEventListener('click', later);

  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', layoutRail);
  // La barre du haut change de hauteur (bouton « Installer » qui apparaît…) : le liseré suit
  if ('ResizeObserver' in window) new ResizeObserver(layoutRail).observe(document.querySelector('.topbar'));
  window.visualViewport?.addEventListener('resize', layoutRail);
  onLanguageChange(() => {
    renderLabels();
    refreshSections();
  });
}
