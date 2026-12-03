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
// - Un appui = ±1 ; appui maintenu = défilement de plus en plus rapide.
// - Le jour et l'année peuvent aussi être tapés au clavier.
// - Même code sur Android, iPhone et ordinateur (page web).
// La valeur est rangée dans un champ caché (AAAA-MM-JJ) : le reste de
// l'appli (enregistrement, QR) ne voit aucune différence.
// =====================================================================

import { getLocale, onLanguageChange, t } from '../i18n/i18n.js';

const pad = (n) => String(n).padStart(2, '0');
const daysIn = (y, m) => new Date(y, m, 0).getDate(); // m : 1-12

/**
 * Transforme un champ caché en sélecteur à flèches.
 * @param {HTMLInputElement} input champ caché (data-field), valeur AAAA-MM-JJ ou vide
 * @param {{defaultYear?: number, minYear?: number, maxYear?: number, showAge?: boolean}} opts
 */
export function setupDateSpinner(input, opts = {}) {
  const thisYear = new Date().getFullYear();
  const minYear = opts.minYear ?? 1900;
  const maxYear = opts.maxYear ?? thisYear;
  const defaultYear = opts.defaultYear ?? 1960; // point de départ : 1962 = 2 clics
  let date = null; // { y, m, d } ou null (vide)

  // ------------------------- Construction -------------------------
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
  const clear = document.createElement('button');
  clear.type = 'button';
  clear.className = 'dspin__clear';
  clear.addEventListener('click', () => set(null));
  footer.append(age, clear);
  input.after(box, footer);

  // --------------------------- Flèches ----------------------------
  function arrow(text, part, dir) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'dspin__arrow';
    b.textContent = text;
    b.dataset.dir = dir;
    let timer = null;
    let count = 0;
    const stop = () => {
      clearTimeout(timer);
      timer = null;
    };
    const repeat = () => {
      count++;
      step(part, dir);
      // de plus en plus vite : 0,4 s puis 0,12 s puis 0,05 s
      timer = setTimeout(repeat, count < 8 ? 120 : 50);
    };
    b.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault(); // pas de sélection de texte ni de loupe sur appui long
      b.setPointerCapture?.(e.pointerId);
      count = 0;
      step(part, dir);
      timer = setTimeout(repeat, 400);
    });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, stop);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    // Clavier (Tab + Entrée / Espace) : un pas
    b.addEventListener('click', (e) => {
      if (e.detail === 0) step(part, dir);
    });
    return b;
  }

  // --------------------------- Logique ----------------------------
  function start() {
    return { y: defaultYear, m: 1, d: 1 };
  }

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
    if (v) {
      const y = Math.min(maxYear, Math.max(minYear, v.y));
      const m = Math.min(12, Math.max(1, v.m));
      const d = Math.min(daysIn(y, m), Math.max(1, v.d));
      date = { y, m, d };
    } else date = null;
    const iso = date ? `${date.y}-${pad(date.m)}-${pad(date.d)}` : '';
    render();
    if (notify && input.value !== iso) {
      input.value = iso;
      input.dispatchEvent(new Event('input', { bubbles: true })); // enregistrement + QR
    }
  }

  /** Relit le champ caché (dossier chargé, import…). */
  function sync() {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input.value || '');
    set(m ? { y: +m[1], m: +m[2], d: +m[3] } : null, false);
  }

  function render() {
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
    clear.textContent = t('date.clear');
    clear.hidden = !date;
    age.textContent = '';
    if (date && opts.showAge) {
      const now = new Date();
      let a = now.getFullYear() - date.y;
      if (now.getMonth() + 1 < date.m || (now.getMonth() + 1 === date.m && now.getDate() < date.d)) a--;
      if (a >= 0) age.textContent = t('date.age', { age: a });
    }
  }

  input.addEventListener('qredo:sync', sync);
  onLanguageChange(render);
  sync();
}
