// =====================================================================
// QREDO - Menu "⋮" de l'en-tête : choix de la langue
// + langue des noms médicaux (seconde langue) quand l'interface n'est
//   pas en FR / NL / DE / EN (arabe, italien…) : question posée une fois.
// ---------------------------------------------------------------------
// Gros boutons (personnes âgées), au doigt, à la souris ou au clavier :
// Échap ou un toucher à côté pour fermer, flèches pour se déplacer.
// Les noms des langues sont écrits dans leur propre langue.
// =====================================================================

import {
  applyTranslations,
  getLanguage,
  getMedLanguage,
  hasChosenMedLanguage,
  LANGUAGES,
  MED_LANGUAGES,
  needsMedLanguage,
  onLanguageChange,
  setLanguage,
  setMedLanguage,
  suggestedMedLanguage,
} from '../i18n/i18n.js';

const nameOf = (code) => LANGUAGES.find((l) => l.code === code).name;
// Interfaces écrites dans un autre alphabet : en y revenant depuis une langue à lettres latines,
// on redemande la seconde langue (l'utilisateur ne l'a peut-être pas comprise la première fois)
const NON_LATIN_UI = ['ar', 'zh'];

const $ = (id) => document.getElementById(id);

function languageItem({ code, name }) {
  const item = document.createElement('button');
  item.type = 'button';
  item.className = 'menu__item';
  item.setAttribute('role', 'menuitemradio');
  item.lang = code;
  item.dataset.lang = code;
  const check = document.createElement('span');
  check.className = 'menu__check';
  check.setAttribute('aria-hidden', 'true');
  check.textContent = '✓';
  item.append(check, name);
  return item;
}

export function setupLanguageMenu() {
  const button = $('btn-menu');
  const list = $('menu-list');
  const items = LANGUAGES.map(languageItem);
  list.append(...items);

  // Seconde langue : noms des médicaments, maladies, allergies… (visible seulement si utile)
  const medTitle = document.createElement('p');
  medTitle.className = 'menu__title menu__title--med';
  medTitle.setAttribute('aria-hidden', 'true');
  medTitle.dataset.i18n = 'medlang.title';
  const medItems = MED_LANGUAGES.map((code) => {
    const item = languageItem({ code, name: nameOf(code) });
    item.classList.add('menu__item--med');
    item.dataset.med = code;
    delete item.dataset.lang;
    return item;
  });
  list.append(medTitle, ...medItems);
  applyTranslations(medTitle);

  const isOpen = () => !list.hidden;
  const allItems = () => [...items, ...(needsMedLanguage() ? medItems : [])];
  const currentItem = () => items.find((i) => i.dataset.lang === getLanguage()) ?? items[0];

  function markCurrent() {
    for (const item of items) item.setAttribute('aria-checked', String(item.dataset.lang === getLanguage()));
    const showMed = needsMedLanguage();
    medTitle.hidden = !showMed;
    for (const item of medItems) {
      item.hidden = !showMed;
      item.setAttribute('aria-checked', String(item.dataset.med === getMedLanguage()));
    }
  }

  function open() {
    list.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    currentItem().focus();
  }

  function close({ focusButton = false } = {}) {
    list.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    if (focusButton) button.focus();
  }

  /** Flèches haut / bas : passe à la langue précédente / suivante. */
  function moveFocus(step) {
    const all = allItems();
    const i = all.indexOf(document.activeElement);
    all[(i + step + all.length) % all.length].focus();
  }

  button.addEventListener('click', () => (isOpen() ? close() : open()));
  for (const item of items) {
    item.addEventListener('click', () => {
      const previous = getLanguage();
      const next = item.dataset.lang;
      setLanguage(next);
      close({ focusButton: true });
      const backToOtherAlphabet = NON_LATIN_UI.includes(next) && !NON_LATIN_UI.includes(previous);
      askMedLanguageOnce({ force: backToOtherAlphabet });
    });
  }
  for (const item of medItems) {
    item.addEventListener('click', () => {
      setMedLanguage(item.dataset.med);
      close({ focusButton: true });
    });
  }
  document.addEventListener('click', (e) => {
    if (isOpen() && !e.target.closest('.menu')) close();
  });
  document.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    if (e.key === 'Escape') close({ focusButton: true });
    else if (e.key === 'ArrowDown') moveFocus(1);
    else if (e.key === 'ArrowUp') moveFocus(-1);
    else return;
    e.preventDefault();
  });

  markCurrent();
  onLanguageChange(markCurrent);
  askMedLanguageOnce(); // première visite avec un téléphone en arabe, en italien…
}

/**
 * « Dans quelle langue connaissez-vous vos médicaments ? »
 * Posée une fois, ou à nouveau (force) quand on revient sur l'arabe / le chinois.
 * Proposée : le choix déjà fait, sinon la langue du pays.
 */
function askMedLanguageOnce({ force = false } = {}) {
  if (!needsMedLanguage() || (hasChosenMedLanguage() && !force)) return;
  const dlg = $('dlg-medlang');
  const box = $('medlang-choices');
  box.innerHTML = '';
  const proposed = hasChosenMedLanguage() ? getMedLanguage() : suggestedMedLanguage();
  for (const code of MED_LANGUAGES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `btn${code === proposed ? ' btn--primary' : ''}`;
    b.lang = code;
    b.textContent = nameOf(code);
    b.addEventListener('click', () => {
      setMedLanguage(code);
      dlg.close();
    });
    box.append(b);
  }
  dlg.oncancel = () => setMedLanguage(proposed); // fermé sans choisir : langue proposée
  applyTranslations(dlg);
  dlg.showModal();
}
