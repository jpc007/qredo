// =====================================================================
// QREDO - Saisie en lettres latines uniquement
// ---------------------------------------------------------------------
// Le QR code est écrit en lettres latines simples (ASCII) pour que
// n'importe quel secouriste puisse le lire. Un texte tapé en lettres
// arabes, hébraïques, cyrilliques, grecques ou asiatiques ne pourrait
// pas y figurer (il disparaîtrait du QR). On prévient donc tout de suite :
// le champ est encadré en rouge et un message explique quoi faire.
// L'interface, elle, peut être en arabe : seuls les champs à taper sont
// concernés.
// =====================================================================

import { t } from '../i18n/i18n.js';

// Arabe (+ formes de présentation), hébreu, syriaque, cyrillique, grec, idéogrammes CJK, coréen,
// ponctuation chinoise et caractères pleine largeur (，。：１２３) d'un clavier chinois
const NON_LATIN = /[\u0370-\u03FF\u0400-\u052F\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF\u3000-\u30FF\u3400-\u9FFF\uAC00-\uD7AF\uFF00-\uFFEF]/;
const TEXT_FIELD = 'input[type="text"], input[type="tel"], input:not([type]), textarea';

/**
 * @param {{form: HTMLElement, toast: Function}} opts
 */
export function setupLatinGuard({ form, toast }) {
  let lastToast = 0;
  const check = (el, warn) => {
    const bad = NON_LATIN.test(el.value || '');
    el.classList.toggle('is-nonlatin', bad);
    if (bad) el.setAttribute('aria-invalid', 'true');
    else el.removeAttribute('aria-invalid');
    if (bad && warn && Date.now() - lastToast > 3000) {
      lastToast = Date.now();
      toast(t('input.latinOnly'));
    }
  };
  form.addEventListener('input', (e) => {
    if (e.target.matches?.(TEXT_FIELD)) check(e.target, true);
  });
  // Dossier chargé ou importé : on signale aussi les champs concernés (sans message)
  return { recheck: () => form.querySelectorAll(TEXT_FIELD).forEach((el) => check(el, false)) };
}
