// =====================================================================
// QREDO - Sélecteur de date à flèches (jour / mois / année)
// ---------------------------------------------------------------------
// Remplace le calendrier du téléphone, trop long pour une date de
// naissance (des dizaines de clics pour remonter en 1962).
//
//        ▲      ▲       ▲
//       14    juin    1975
//        ▼      ▼       ▼
//
// - Un appui = ±1 ; appui maintenu (immobile) = défilement rapide.
// - Le jour et l'année peuvent aussi être tapés au clavier.
// SÉCURITÉ (personnes âgées, défilement de la page au doigt) :
// - une flèche ne réagit qu'à un VRAI appui : si le doigt glisse, c'est
//   un défilement de la page, rien ne change ;
// - date remplie = VERROUILLÉE : affichée en clair avec « ✏️ Modifier » ;
// - après un changement : « ↶ Annuler » pendant quelques secondes.
// Même code sur Android, iPhone et ordinateur (page web).
// La valeur est rangée dans un champ caché (AAAA-MM-JJ).
// =====================================================================

import { getLocale, onLanguageChange, t } from '../i18n/i18n.js';

const pad = (n) => String(n).padStart(2, '0');
const daysIn = (y, m) => new Date(y, m, 0).getDate(); // m : 1-12
const MOVE_TOLERANCE = 10; // px : au-delà, c'est un défilement de la page
const HOLD_DELAY = 500; // ms immobile avant le défilement rapide
const UNDO_DELAY = 8000; // ms pendant lesquels « Annuler » reste proposé

/**
 * Transforme un champ caché en sélecteur à flèches.
 * @param {HTMLInputElement} input champ caché, valeur AAAA-MM-JJ ou vide
 * @param {{defaultYear?: number, minYear?: number, maxYear?: number, showAge?: boolean, lockable?: boolean}} opts
 *   lockable : une date remplie s'affiche verrouillée (bouton « Modifier »)
 */
export function setupDateSpinner(input, opts = {}) {
  const thisYear = new Date().getFullYear();
  const minYear = opts.minYear ?? 1900;
  const maxYear = opts.maxYear ?? thisYear;
  const defaultYear = opts.defaultYear ?? 1960; // point de départ : 1962 = 3 appuis
  let date = null; // { y, m, d } ou null (vide)
  let unlocked = !opts.lockable;
  let undoValue = null; // valeur avant la série de changements en cours
  let undoTimer = null;

  // ------------------------- Construction -------------------------
  const wrap = document.createElement('div');
  wrap.className = 'dspin-wrap';

  // Affichage verrouillé : « 14 juin 1975 · 51 ans   ✏️ Modifier »
  const locked = document.createElement('div');
  locked.className = 'dspin-locked';
  const lockedText = document.createElement('span');
  lockedText.className = 'dspin-locked__text';
  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'btn dspin-locked__edit';
  editBtn.addEventListener('click', () => {
    unlocked = true;
    render();
  });
  locked.append(lockedText, editBtn);

  const box = document.createElement('div');
  box.className = 'dspin';
  const cols = {};
  for (const part of ['d', 'm', 'y']) {
    const col = document.createElement('div');
    col.className = `dspin__col dspin__col--${part}`;
    const up = arrow('▲', part, +1);
    const down = arrow('▼', part, -1);
    let value;
    if (part === 'm') {
      value = document.createElement('output');
      value.className = 'dspin__value';
    } else {
      value = document.createElement('input');
      value.className = 'dspin__value';
      value.type = 'text';
      value.inputMode = 'numeric';
      value.autocomplete = 'off';
      value.maxLength = part === 'y' ? 4 : 2;
      value.addEventListener('focus', () => value.select());
      value.addEventListener('change', () => typed(part, value.value));
      value.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault();
          step(part, e.key === 'ArrowUp' ? 1 : -1);
        } else if (e.key === 'Enter') {
          e.preventDefault();
          value.blur();
        }
      });
    }
    const label = document.createElement('span');
    label.className = 'dspin__label';
    col.append(up, value, down, label);
    box.append(col);
    cols[part] = { value, label, up, down };
  }

  const footer = document.createElement('div');
  footer.className = 'dspin__footer';
  const age = document.createElement('span');
  age.className = 'dspin__age';
  const undo = document.createElement('button');
  undo.type = 'button';
  undo.className = 'dspin__undo';
  undo.addEventListener('click', () => {
    const v = undoValue;
    hideUndo();
    setIso(v ?? '');
  });
  const done = document.createElement('button');
  done.type = 'button';
  done.className = 'btn dspin__done';
  done.addEventListener('click', () => {
    unlocked = false;
    hideUndo();
    render();
  });
  const clear = document.createElement('button');
  clear.type = 'button';
  clear.className = 'dspin__clear';
  clear.addEventListener('click', () => set(null));
  footer.append(age, undo, done, clear);

  wrap.append(locked, box, footer);
  input.after(wrap);

  // --------------------------- Flèches ----------------------------
  // Un pas seulement si le doigt se pose ET se relève sans bouger.
  // Appui maintenu immobile 0,5 s : défilement rapide.
  // Le doigt glisse : défilement de la page, la date ne change pas.
  function arrow(text, part, dir) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'dspin__arrow';
    b.textContent = text;
    let timer = null;
    let count = 0;
    let origin = null; // { x, y } du doigt posé, null = aucun appui en cours
    let repeating = false;
    const stop = () => {
      clearTimeout(timer);
      timer = null;
      origin = null;
      repeating = false;
    };
    const repeat = () => {
      repeating = true;
      count++;
      step(part, dir);
      timer = setTimeout(repeat, count < 8 ? 140 : 60); // de plus en plus vite
    };
    b.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      origin = { x: e.clientX, y: e.clientY };
      count = 0;
      repeating = false;
      timer = setTimeout(repeat, HOLD_DELAY);
    });
    b.addEventListener('pointermove', (e) => {
      if (origin && Math.hypot(e.clientX - origin.x, e.clientY - origin.y) > MOVE_TOLERANCE) stop();
    });
    b.addEventListener('pointerup', () => {
      const wasTap = origin && !repeating;
      stop();
      if (wasTap) step(part, dir);
    });
    // Le navigateur a pris la main pour faire défiler la page : on annule
    for (const ev of ['pointercancel', 'pointerleave']) b.addEventListener(ev, stop);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    // Clavier (Tab + Entrée / Espace) : un pas
    b.addEventListener('click', (e) => {
      if (e.detail === 0) step(part, dir);
    });
    return b;
  }

  // --------------------------- Logique ----------------------------
  const start = () => ({ y: defaultYear, m: 1, d: 1 });
  const iso = (v) => (v ? `${v.y}-${pad(v.m)}-${pad(v.d)}` : '');

  function step(part, dir) {
    if (!date) {
      set(start()); // premier appui : on part du 1er janvier 1960
      return;
    }
    let { y, m, d } = date;
    if (part === 'd') {
      const max = daysIn(y, m);
      d = ((d - 1 + dir + max) % max) + 1; // 31 -> 1, 1 -> 31
    } else if (part === 'm') {
      m = ((m - 1 + dir + 12) % 12) + 1; // déc. -> janv.
    } else {
      y = Math.min(maxYear, Math.max(minYear, y + dir));
    }
    set({ y, m, d });
  }

  function typed(part, text) {
    const n = parseInt(String(text).replace(/\D/g, ''), 10);
    const cur = date || start();
    if (isNaN(n)) return render();
    if (part === 'd') set({ ...cur, d: n });
    else {
      // "62" -> 1962, "05" -> 2005 (années à 2 chiffres)
      let y = n;
      if (n < 100) y = n + 2000 > maxYear ? 1900 + n : 2000 + n;
      set({ ...cur, y });
    }
  }

  /** Change la date (ou null), corrige les impossibles (31 février), prévient le formulaire. */
  function set(v, notify = true) {
    const before = input.value;
    if (v) {
      const y = Math.min(maxYear, Math.max(minYear, v.y));
      const m = Math.min(12, Math.max(1, v.m));
      const d = Math.min(daysIn(y, m), Math.max(1, v.d));
      date = { y, m, d };
    } else date = null;
    const value = iso(date);
    if (notify && before !== value) {
      if (opts.lockable && before) offerUndo(before);
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true })); // enregistrement + QR
    }
    render();
  }

  function setIso(value) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
    set(m ? { y: +m[1], m: +m[2], d: +m[3] } : null);
  }

  /** « ↶ Annuler » : revient à la date d'avant la série de changements. */
  function offerUndo(previous) {
    if (undoValue === null) undoValue = previous; // début d'une série
    clearTimeout(undoTimer);
    undoTimer = setTimeout(hideUndo, UNDO_DELAY);
  }
  function hideUndo() {
    clearTimeout(undoTimer);
    undoValue = null;
    render();
  }

  /** Relit le champ caché (dossier chargé, import…) : la date revient verrouillée. */
  function sync() {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input.value || '');
    clearTimeout(undoTimer);
    undoValue = null;
    if (opts.lockable) unlocked = false;
    set(m ? { y: +m[1], m: +m[2], d: +m[3] } : null, false);
  }

  function formatLong(v) {
    return new Intl.DateTimeFormat(getLocale(), { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(v.y, v.m - 1, v.d));
  }

  function ageOf(v) {
    const now = new Date();
    let a = now.getFullYear() - v.y;
    if (now.getMonth() + 1 < v.m || (now.getMonth() + 1 === v.m && now.getDate() < v.d)) a--;
    return a >= 0 ? a : null;
  }

  function render() {
    const isLocked = opts.lockable && date && !unlocked;
    locked.hidden = !isLocked;
    box.hidden = !!isLocked;
    const months = new Intl.DateTimeFormat(getLocale(), { month: 'short' });
    cols.d.value.value = date ? pad(date.d) : '––';
    cols.m.value.textContent = date ? months.format(new Date(2000, date.m - 1, 1)).replace('.', '') : '––';
    cols.y.value.value = date ? String(date.y) : '––––';
    for (const [part, key] of [
      ['d', 'date.day'],
      ['m', 'date.month'],
      ['y', 'date.year'],
    ]) {
      cols[part].label.textContent = t(key);
      cols[part].up.setAttribute('aria-label', `${t(key)} +1`);
      cols[part].down.setAttribute('aria-label', `${t(key)} −1`);
      if (part !== 'm') cols[part].value.setAttribute('aria-label', t(key));
    }
    const a = date && opts.showAge ? ageOf(date) : null;
    age.textContent = a !== null && !isLocked ? t('date.age', { age: a }) : '';
    lockedText.textContent = date ? formatLong(date) + (a !== null ? ` · ${t('date.ageShort', { age: a })}` : '') : '';
    editBtn.textContent = t('date.edit');
    clear.textContent = t('date.clear');
    clear.hidden = !date || isLocked;
    done.textContent = t('date.done');
    done.hidden = !(opts.lockable && date && unlocked);
    undo.hidden = undoValue === null;
    if (undoValue !== null) {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(undoValue);
      undo.textContent = t('date.undo', { date: m ? formatLong({ y: +m[1], m: +m[2], d: +m[3] }) : '—' });
    }
  }

  input.addEventListener('qredo:sync', sync);
  onLanguageChange(render);
  sync();
}
