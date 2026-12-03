// =====================================================================
// QREDO - Cadenas : dossier en lecture seule
// ---------------------------------------------------------------------
// Un appui sur 🔓 / 🔒 (barre du haut) verrouille tout le dossier : on
// peut lire, faire défiler, ouvrir les rubriques et regarder les
// documents, mais rien ne peut être modifié par erreur (en faisant
// défiler au doigt, ou quand on montre le téléphone à un médecin).
// Le texte reste parfaitement lisible (pas grisé). Choix mémorisé.
// =====================================================================

import { onLanguageChange, t } from '../i18n/i18n.js';

const KEY = 'qredo.locked';
// Icônes dessinées (identiques sur tous les téléphones, contrairement aux emojis 🔒 🔓)
const SHACKLE_CLOSED = 'M7.5 10.5V7.5a4.5 4.5 0 0 1 9 0v3';
const SHACKLE_OPEN = 'M7.5 10.5V7.5a4.5 4.5 0 0 1 8.7-1.6';
const lockIcon = (closed) =>
  `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">` +
  `<path d="${closed ? SHACKLE_CLOSED : SHACKLE_OPEN}" fill="none" stroke="#9aa5b1" stroke-width="2.6" stroke-linecap="round"/>` +
  `<rect x="4.5" y="10.5" width="15" height="11" rx="2.6" fill="#f9a825"/>` +
  `<circle cx="12" cy="15.3" r="1.8" fill="#6d4c41"/><rect x="11.15" y="15.5" width="1.7" height="3.3" rx=".8" fill="#6d4c41"/></svg>`;
const $ = (id) => document.getElementById(id);

/**
 * @param {{form: HTMLFormElement, toast: Function}} opts
 */
export function setupLock({ form, toast }) {
  const btn = $('btn-lock');
  const banner = $('lock-banner');
  let locked = localStorage.getItem(KEY) === '1';

  /** Désactive (ou réactive) les champs et boutons du dossier. */
  function applyToControls() {
    for (const el of form.querySelectorAll('input, select, textarea, button')) {
      // Restent utilisables : ouvrir / fermer une rubrique, regarder un document, « Modifier » de la date
      if (el.closest('.card__head') || el.classList.contains('doc-thumb') || el.closest('.sections-all')) continue;
      if (locked) {
        if (!el.disabled) {
          el.dataset.lockDisabled = '1';
          el.disabled = true;
        }
      } else if (el.dataset.lockDisabled) {
        delete el.dataset.lockDisabled;
        el.disabled = false;
      }
    }
  }

  function render() {
    document.body.classList.toggle('is-locked', locked);
    btn.innerHTML = lockIcon(locked);
    btn.setAttribute('aria-pressed', String(locked));
    const label = t(locked ? 'lock.unlock' : 'lock.lock');
    btn.title = label;
    btn.setAttribute('aria-label', label);
    banner.hidden = !locked;
    applyToControls();
  }

  btn.addEventListener('click', () => {
    locked = !locked;
    localStorage.setItem(KEY, locked ? '1' : '0');
    // La date de naissance revient verrouillée (affichage en clair)
    form.querySelectorAll('input[type="hidden"][data-field]').forEach((el) => el.dispatchEvent(new Event('qredo:sync')));
    render();
    toast(t(locked ? 'lock.lockedToast' : 'lock.unlockedToast'));
  });

  // Lignes ajoutées plus tard (dossier chargé, import…) : elles suivent l'état du cadenas
  let pending = false;
  new MutationObserver(() => {
    if (!locked || pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      applyToControls();
    });
  }).observe(form, { childList: true, subtree: true });

  // Appui sur un champ alors que le dossier est verrouillé : on attire l'attention sur le cadenas.
  // TAPER ≠ FAIRE DÉFILER : on écoute l'événement « click », que le navigateur n'envoie QUE pour
  // un appui bref sans déplacement. Un glissé du doigt (faire monter / descendre la page) ne
  // produit jamais de « click » : il ne déclenche donc jamais ce rappel.
  // (Les champs désactivés laissent passer l'appui à leur cadre grâce au CSS pointer-events.)
  const FIELD = 'label, .row, .dspin-wrap, .field, .check, input, select, textarea, .btn';
  let lastToast = 0;
  form.addEventListener('click', (e) => {
    if (!locked) return;
    if (e.target.closest('.card__head, .doc-thumb, .doc-list, .sections-all, .hint')) return;
    if (!e.target.closest(FIELD)) return;
    // Le cadenas « appelle » : il pulse et s'entoure d'un halo, le téléphone vibre légèrement
    btn.classList.remove('is-calling');
    void btn.offsetWidth; // relance l'animation à chaque appui
    btn.classList.add('is-calling');
    navigator.vibrate?.(40);
    if (Date.now() - lastToast > 2500) {
      lastToast = Date.now();
      toast(t('lock.hint'));
    }
  });
  btn.addEventListener('animationend', () => btn.classList.remove('is-calling'));

  onLanguageChange(render);
  render();
  return { isLocked: () => locked };
}
