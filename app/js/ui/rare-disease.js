// =====================================================================
// QREDO - Rubrique « Maladie rare » reliée à la liste Orphanet
// ---------------------------------------------------------------------
// - Suggestions pendant la frappe (nom officiel + synonymes), dans la
//   langue des noms médicaux du patient, SANS connexion (liste intégrée).
// - Maladie reconnue : code ORPHA retenu (ex. ORPHA:558 = syndrome de
//   Marfan) + nom anglais officiel pour le QR code :
//      RARE DISEASE: MARFAN SYNDROME (ORPHA:558)
// - Lien vers la fiche Orphanet (conduite à tenir, guide d'urgence) :
//   s'ouvre sur le site d'Orphanet (connexion nécessaire à ce moment-là).
// - Maladie non trouvée : le texte tapé va tel quel dans le QR.
// =====================================================================

import { englishName, findOrpha, loadOrpha, localName, orphaInfo, orphaUrl, searchOrpha } from '../core/orpha-db.js';
import { getMedLanguage, onLanguageChange, t } from '../i18n/i18n.js';

const $ = (id) => document.getElementById(id);

export function setupRareDisease() {
  const input = document.querySelector('[data-field="rareDisease"]');
  const codeField = document.querySelector('[data-field="rareOrpha"]');
  const enField = document.querySelector('[data-field="rareOrphaName"]');
  const list = $('dl-orpha');
  const status = $('rare-status');
  const source = $('rare-source');
  let ready = false;

  async function ensureLoaded() {
    if (!ready) source.textContent = t('rare.loading');
    const db = await loadOrpha(getMedLanguage());
    ready = !!db;
    renderSource();
    return db;
  }

  function renderSource() {
    const info = orphaInfo();
    source.textContent = info ? t('rare.source', { count: info.count.toLocaleString() }) : t('rare.unavailable');
  }

  /** Met les champs cachés (code ORPHA, nom anglais) en accord avec le texte, et prévient le formulaire. */
  function resolve(notify) {
    const code = ready ? findOrpha(input.value) : codeField.value ? +codeField.value : null;
    const newCode = code ? String(code) : '';
    const newEn = code ? englishName(code) || enField.value : '';
    const changed = newCode !== codeField.value || newEn !== enField.value;
    codeField.value = newCode;
    enField.value = newEn;
    renderStatus();
    if (changed && notify) codeField.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function renderStatus() {
    status.innerHTML = '';
    const code = codeField.value;
    if (code) {
      const ok = document.createElement('span');
      ok.className = 'rare-status__ok';
      ok.textContent = t('rare.recognized', { code: `ORPHA:${code}` });
      const a = document.createElement('a');
      a.href = orphaUrl(code, getMedLanguage());
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = t('rare.orphaLink');
      status.append(ok, document.createElement('br'), a);
    } else if (input.value.trim() && ready) {
      status.textContent = t('rare.notFound');
    }
  }

  // Suggestions pendant la frappe (liste <datalist>)
  function suggest() {
    list.innerHTML = '';
    for (const r of searchOrpha(input.value)) {
      const o = document.createElement('option');
      o.value = r.name;
      o.label = r.via ? `${r.via} · ORPHA:${r.code}` : `ORPHA:${r.code}`;
      list.append(o);
    }
  }

  input.addEventListener('focus', ensureLoaded);
  input.addEventListener('input', async () => {
    await ensureLoaded();
    suggest();
    resolve(false); // le formulaire reçoit déjà l'événement « input » du champ
  });
  input.addEventListener('change', () => resolve(true));

  // Dossier chargé / importé (QR « RARE DISEASE: MARFAN SYNDROME (ORPHA:558) ») :
  // on affiche le nom dans la langue du patient si on le connaît
  async function sync() {
    if (codeField.value || input.value) await ensureLoaded();
    const code = codeField.value;
    if (code && ready) {
      const local = localName(code);
      const fromQr = !input.value || input.value.toUpperCase() === enField.value.toUpperCase();
      // Nom écrit dans une autre langue (la seconde langue a changé) : nom officiel de la nouvelle langue
      const otherLanguage = findOrpha(input.value) !== +code;
      if (local && (fromQr || otherLanguage) && input.value !== local) {
        input.value = local;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        return;
      }
    }
    resolve(false);
  }
  input.addEventListener('qredo:sync', sync);

  onLanguageChange(async () => {
    if (!ready && !input.value) return;
    ready = false;
    await ensureLoaded(); // liste dans la nouvelle langue des noms médicaux
    await sync(); // nom de la maladie dans cette langue
  });

  // Préchargement discret quand le téléphone est en ligne : la liste sera ensuite disponible hors ligne
  const warm = () => navigator.onLine !== false && loadOrpha(getMedLanguage()).then((db) => ((ready = !!db), renderSource(), sync()));
  ('requestIdleCallback' in window ? requestIdleCallback : (f) => setTimeout(f, 3000))(warm);
  renderSource();
}
