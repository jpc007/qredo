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
    btn.textContent = locked ? '🔒' : '🔓';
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

  // Appui sur un champ verrouillé : on explique comment déverrouiller (pas plus d'une fois toutes les 4 s)
  let lastHint = 0;
  form.addEventListener(
    'click',
    (e) => {
      if (!locked || e.target.closest('.card__head, .doc-thumb, .sections-all')) return;
      if (!e.target.closest('label, .row, .dspin-wrap, .check, .btn')) return;
      if (Date.now() - lastHint > 4000) {
        lastHint = Date.now();
        toast(t('lock.hint'));
      }
    },
    true,
  );

  onLanguageChange(render);
  render();
  return { isLocked: () => locked };
}
