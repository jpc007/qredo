// =====================================================================
// QREDO - Point d'entrée de l'application
// ---------------------------------------------------------------------
// Relie le formulaire, le QR code, le fond d'écran, l'import/export,
// le scanner, l'installation sur le téléphone et la langue de l'interface.
// =====================================================================

import { buildQrText, byteLength, BYTE_TARGET, emptyDossier, isQredoText, parseQrText } from './core/qr-text.js';
import { makeQr, qrInfo, renderQrToCanvas } from './core/qr-render.js';
import {
  clearDossier,
  backupFingerprint,
  downloadBlob,
  importBackupFile,
  lastBackup,
  loadDossier,
  normalizeDossier,
  canOpenFile,
  canUseFolder,
  openBackupFile,
  readBackupFolder,
  setBeforePick,
  requestPersistentStorage,
  saveBackupFile,
  saveDossier,
  today,
} from './core/storage.js';
import { SAMPLES } from './data/sample-dossier.js';
import { clearDocuments, getDocumentImages, listDocuments, onDocumentsChange, replaceAllDocuments } from './core/documents.js';
import { setupDocuments } from './ui/documents.js';
import { refreshSections, setupSections } from './ui/sections.js';
import { setupLock } from './ui/lock.js';
import { setupLatinGuard } from './ui/latin-guard.js';
import { setupRareDisease } from './ui/rare-disease.js';
import { setupSendDossier } from './ui/send-dossier.js';
import { addMedRow, fillForm, readForm, refreshMedRows, setupForm } from './ui/form.js';
import { setupMedCamera } from './ui/med-camera.js';
import { drugDbMeta, loadDrugDb } from './core/drug-db.js';
import { canvasToBlob, renderWallpaper, wallpaperSize } from './ui/wallpaper.js';
import { decodeImageFile, startScanner } from './ui/scanner.js';
import { printCard } from './ui/print-card.js';
import { setupLanguageMenu } from './ui/lang-menu.js';
import { renderInteractions } from './ui/interactions-panel.js';
import { isIOS } from './core/device.js';
import { clockSource, parseStamp, syncClock, syncClockIfStale, utcStamp } from './core/clock.js';
import { applyTranslations, getLocale, onLanguageChange, t } from './i18n/i18n.js';

export const APP_VERSION = '1.9.0';

const $ = (id) => document.getElementById(id);
const form = $('dossier-form');

let state = loadDossier(); // le dossier courant
let currentQr = null; // le QR code courant

// ---------------------------------------------------------------------
// Petits outils
// ---------------------------------------------------------------------
function debounce(fn, ms) {
  let t;
  let pending = null; // arguments de l'appel en attente
  const run = () => {
    const args = pending;
    pending = null;
    fn(...args);
  };
  const debounced = (...args) => {
    pending = args;
    clearTimeout(t);
    t = setTimeout(run, ms);
  };
  /** Exécute tout de suite l'appel en attente (ex. avant de quitter l'appli). */
  debounced.flush = () => {
    clearTimeout(t);
    if (pending) run();
  };
  return debounced;
}

let toastTimer;
function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.hidden = true), 3500);
}

const hasData = (d) => !!(d.lastName || d.firstName || d.allergies.length || d.meds.length || listDocuments().length);

// ---------------------------------------------------------------------
// Mise à jour du QR code et des statistiques
// ---------------------------------------------------------------------
function refresh() {
  const text = buildQrText(state);
  const bytes = byteLength(text);
  const bytesWithAccents = byteLength(buildQrText(state, false));

  $('qr-text').textContent = text;
  $('st-chars').textContent = text.length;
  $('st-saved').textContent = Math.max(0, bytesWithAccents - bytes);

  // Jauge : vert <= 700, orange <= 900, rouge au-delà
  const bar = $('gauge-bar');
  bar.style.width = Math.min(100, (bytes / BYTE_TARGET) * 100) + '%';
  const level = bytes <= 700 ? 'ok' : bytes <= BYTE_TARGET ? 'warn' : 'over';
  bar.dataset.level = level;
  $('gauge-text').textContent = t('qr.bytes', { bytes, max: BYTE_TARGET });
  $('gauge-status').textContent = t({ ok: 'qr.statusOk', warn: 'qr.statusWarn', over: 'qr.statusOver' }[level]);

  // QR code
  const canvas = $('qr-canvas');
  const err = $('qr-error');
  try {
    currentQr = makeQr(text);
    const { version, modules } = qrInfo(currentQr);
    $('st-version').textContent = version;
    $('st-modules').textContent = modules;
    // Taille d'affichage gérée par le CSS (#qr-canvas : 100 % du cadre, max 340 px)
    renderQrToCanvas(canvas, currentQr, 340, { fixedSize: false });
    canvas.hidden = false;
    err.hidden = true;
  } catch {
    currentQr = null;
    canvas.hidden = true;
    err.hidden = false;
    err.textContent = t('qr.tooLong');
    $('st-version').textContent = '–';
    $('st-modules').textContent = '–';
  }
  renderUpdatedBanner();
  renderEmptyBanner();
  // Avis au patient : interactions possibles entre ses médicaments
  renderInteractions($('med-interactions'), state.meds);
  updateWallpaperPreview();
}

/** Bandeau "Dernière mise à jour" : heure locale du téléphone + UTC (celle du QR). */
function renderUpdatedBanner() {
  const el = $('updated-banner');
  const st = parseStamp(state.updated);
  if (!st) {
    el.textContent = t('updated.none');
    return;
  }
  const local = new Intl.DateTimeFormat(getLocale(), {
    dateStyle: 'full',
    ...(st.hasTime ? { timeStyle: 'short' } : {}),
  }).format(st.date);
  el.innerHTML = '';
  const title = document.createElement('strong');
  title.textContent = t('updated.title');
  const when = document.createElement('span');
  when.textContent = ` ${local}`;
  const utc = document.createElement('small');
  utc.textContent = `${state.updated} · ${t(clockSource() === 'server' ? 'updated.server' : 'updated.device')}`;
  el.append('📅 ', title, when, document.createElement('br'), utc);
  // Rassurer : le dossier est enregistré tout seul ; dire où en est le fichier de sauvegarde
  const saved = document.createElement('span');
  saved.className = 'saved-line';
  saved.textContent = `✓ ${t('save.auto')} · ${backupInfo()}`;
  el.append(saved);
}

/** "Dernière sauvegarde dans un fichier : …" (ou jamais / à jour). */
function backupInfo() {
  const b = lastBackup();
  if (!b) return t('save.never');
  const when = new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(b.at));
  const date = b.name ? `${b.name}, ${when}` : when;
  return t(backupUpToDate() ? 'save.lastFileUpToDate' : 'save.lastFile', { date });
}
function backupUpToDate() {
  const b = lastBackup();
  return !!b && b.fp === backupFingerprint(state, listDocuments());
}

let persistAsked = false;
const onFormChange = debounce(() => {
  state = readForm(form);
  state.updated = utcStamp();
  saveDossier(state);
  refresh();
  // Dès qu'il y a des données : demander que le navigateur ne les efface jamais
  if (!persistAsked && hasData(state)) {
    persistAsked = true;
    requestPersistentStorage();
  }
}, 120);

function loadIntoForm(d) {
  state = normalizeDossier(d);
  if (!state.updated) state.updated = utcStamp();
  fillForm(form, state);
  saveDossier(state);
  refresh();
  refreshSections();
}

// ---------------------------------------------------------------------
// Fond d'écran
// ---------------------------------------------------------------------
function buildWallpaper() {
  if (!currentQr) throw new Error(t('wallpaper.noQr'));
  return renderWallpaper(currentQr, wallpaperSize($('sel-wallpaper').value), state.updated);
}

const updateWallpaperPreview = debounce(() => {
  if (!currentQr) return;
  const c = buildWallpaper();
  // Aperçu réduit (plus léger)
  const small = document.createElement('canvas');
  small.width = 270;
  small.height = Math.round((270 * c.height) / c.width);
  small.getContext('2d').drawImage(c, 0, 0, small.width, small.height);
  $('wallpaper-img').src = small.toDataURL('image/png');
}, 400);

async function wallpaperFile() {
  const c = buildWallpaper();
  const blob = await canvasToBlob(c);
  return new File([blob], `${t('wallpaper.fileName')}-${c.width}x${c.height}.png`, { type: 'image/png' });
}

$('sel-wallpaper').addEventListener('change', updateWallpaperPreview);

$('btn-wallpaper').addEventListener('click', async () => {
  try {
    const f = await wallpaperFile();
    downloadBlob(f, f.name);
    toast(t('wallpaper.saved'));
  } catch (e) {
    toast(e.message);
  }
});

// Partage (WhatsApp, e-mail, Galerie…) si le navigateur le permet
const shareTest = new File([new Blob(['x'])], 't.png', { type: 'image/png' });
if (navigator.canShare && navigator.canShare({ files: [shareTest] })) {
  $('btn-share').hidden = false;
  $('btn-share').addEventListener('click', async () => {
    try {
      const f = await wallpaperFile();
      await navigator.share({ files: [f], title: t('wallpaper.shareTitle') });
    } catch (e) {
      if (e.name !== 'AbortError') toast(e.message);
    }
  });
}

// ---------------------------------------------------------------------
// QR en plein écran (pour le secouriste qui scanne depuis l'appli)
// ---------------------------------------------------------------------
let wakeLock = null;
$('btn-fullscreen').addEventListener('click', async () => {
  if (!currentQr) return;
  const ov = $('overlay-qr');
  ov.hidden = false;
  const size = Math.floor(Math.min(window.innerWidth, window.innerHeight) * 0.92);
  renderQrToCanvas($('qr-canvas-big'), currentQr, size);
  try {
    wakeLock = await navigator.wakeLock?.request('screen');
  } catch {
    /* facultatif */
  }
});
$('overlay-qr').addEventListener('click', () => {
  $('overlay-qr').hidden = true;
  wakeLock?.release?.();
  wakeLock = null;
});

// ---------------------------------------------------------------------
// Offrir QREDO à un proche : QR code de l'adresse de l'application
// ---------------------------------------------------------------------
// Adresse calculée (sans "?exemple") : reste juste si le site déménage.
const APP_URL = new URL('./', location.href).href;

$('btn-invite').addEventListener('click', () => {
  $('overlay-invite').hidden = false;
  $('invite-url').textContent = APP_URL;
  const size = Math.floor(Math.min(window.innerWidth * 0.8, window.innerHeight * 0.6));
  renderQrToCanvas($('qr-canvas-invite'), makeQr(APP_URL), size);
});
$('overlay-invite').addEventListener('click', () => ($('overlay-invite').hidden = true));

if (navigator.share) {
  $('btn-invite-share').hidden = false;
  $('btn-invite-share').addEventListener('click', async () => {
    try {
      await navigator.share({
        title: 'QREDO',
        text: t('invite.shareText'),
        url: APP_URL,
      });
    } catch (e) {
      if (e.name !== 'AbortError') toast(e.message);
    }
  });
}

// ---------------------------------------------------------------------
// Import depuis un QR QREDO (caméra ou photo)
// ---------------------------------------------------------------------
function applyImport(text) {
  if (!isQredoText(text)) return toast(t('import.notQredo'));
  const d = parseQrText(text);
  const who = [d.lastName, d.firstName].filter(Boolean).join(' ') || t('import.noName');
  if (hasData(state) && !confirm(t('import.confirmQr', { who }))) return;
  loadIntoForm(d);
  toast(t('import.doneQr', { who }));
}

$('btn-scan').addEventListener('click', async () => {
  try {
    await startScanner((text) => {
      if (!isQredoText(text)) return false;
      setTimeout(() => applyImport(text), 0);
      return true;
    });
  } catch (e) {
    toast(e.name === 'NotAllowedError' ? t('camera.denied') : e.message);
  }
});

$('btn-scan-image').addEventListener('click', () => $('file-image').click());
$('file-image').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const text = await decodeImageFile(file);
    if (!text) return toast(t('import.noQrInImage'));
    applyImport(text);
  } catch (err) {
    toast(err.message);
  }
});

// ---------------------------------------------------------------------
// Fichier de sauvegarde, impression, démo
// ---------------------------------------------------------------------
/**
 * Écrit le dossier dans le fichier de sauvegarde UNIQUE (réécrit à chaque fois).
 * @returns {Promise<{mode, name}|null>} null si l'utilisateur a annulé
 */
async function backupToFile(opts = {}) {
  onFormChange.flush();
  if (listDocuments().length) toast(t('save.inProgress')); // fichier plus gros avec les photos
  let res;
  try {
    res = await saveBackupFile(state, { ...opts, documents: listDocuments(), getImages: getDocumentImages });
  } catch {
    toast(t('docs.error'));
    return null;
  }
  if (!res) return null;
  renderUpdatedBanner();
  const count = listDocuments().length;
  if (res.mode === 'folder') toast(t('save.doneFolder', { name: res.name, count: res.count }));
  else if (count) toast(t('save.doneWithPhotos', { name: res.name, count })); // les photos sont DANS le fichier
  else toast(t(res.mode === 'file' ? 'save.doneFile' : 'save.done', { name: res.name }));
  return res;
}

// Restauration complète depuis un dossier QREDO (fiche + photos)
async function restoreFromFolder() {
  if (hasData(state) && !confirm(t('docs.confirmRestore'))) return;
  let res;
  try {
    res = await readBackupFolder();
  } catch (err) {
    toast(err.message || t('docs.error'));
    return;
  }
  if (!res) return;
  toast(t('docs.processing'));
  loadIntoForm(res.dossier);
  await replaceAllDocuments(res.items);
  toast(t(res.missing ? 'docs.restoredMissing' : 'docs.restored', { count: res.items.length, missing: res.missing }));
}

setupDocuments({
  toast,
  onSaveFolder: () => backupToFile({ folder: true }),
  onRestoreFolder: restoreFromFolder,
});
onDocumentsChange(() => {
  renderUpdatedBanner(); // "sauvegarde à jour / modifiée depuis"
  refreshSections(); // résumé de la rubrique Documents
});
$('btn-export').addEventListener('click', () => backupToFile());
$('btn-save').addEventListener('click', () => backupToFile());
$('btn-backup-where').addEventListener('click', () => backupToFile({ choose: true }));
/** Restaurer depuis un fichier : Chrome 132+ retient ce fichier (réécrit ensuite, pas de « (1) »). */
async function restoreFromFile() {
  if (!canOpenFile()) {
    $('file-import').click(); // anciens navigateurs : choix de fichier classique
    return;
  }
  let backup;
  try {
    backup = await openBackupFile();
  } catch (err) {
    toast(err.message || t('docs.error'));
    return;
  }
  if (backup) await applyBackup(backup);
}

/** Remet la fiche ET les photos d'un fichier de sauvegarde. */
async function applyBackup(backup) {
  if (hasData(state) && !confirm(t('import.confirmFile'))) return;
  loadIntoForm(backup.dossier);
  // Fichier avec photos (version 2) : elles remplacent celles de l'appareil.
  // Ancien fichier sans photos : on garde celles qui sont déjà là.
  if (backup.hasPhotos) {
    toast(t('docs.processing'));
    await replaceAllDocuments(backup.items);
  }
  toast(backup.hasPhotos ? t('import.doneWithPhotos', { count: backup.items.length }) : t('import.doneFile'));
}
$('btn-import').addEventListener('click', restoreFromFile);

// Consigne juste avant la fenêtre « Enregistrer » / « choix du dossier » d'Android
setBeforePick(
  (kind) =>
    new Promise((resolve) => {
      const dlg = $('dlg-savehint');
      $('savehint-text').textContent = t(kind === 'folder' ? 'savehint.folder' : 'savehint.file');
      const done = (ok) => {
        $('btn-savehint-ok').onclick = $('btn-savehint-cancel').onclick = dlg.oncancel = null;
        dlg.close();
        resolve(ok);
      };
      $('btn-savehint-ok').onclick = () => done(true);
      $('btn-savehint-cancel').onclick = () => done(false);
      dlg.oncancel = () => done(false);
      dlg.showModal();
    }),
);

// Bandeau « fiche vide » : proposer de restaurer (masqué pour la séance si « Plus tard »)
function renderEmptyBanner() {
  const empty = !hasData(state) && sessionStorage.getItem('qredo.emptyLater') !== '1';
  $('empty-banner').hidden = !empty;
  $('btn-empty-folder').hidden = !canUseFolder();
}
$('btn-empty-file').addEventListener('click', restoreFromFile);
$('btn-empty-folder').addEventListener('click', () => restoreFromFolder());
$('btn-empty-close').addEventListener('click', () => {
  sessionStorage.setItem('qredo.emptyLater', '1');
  renderEmptyBanner();
});
$('file-import').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    await applyBackup(await importBackupFile(file));
  } catch (err) {
    toast(err.message);
  }
});

$('btn-print').addEventListener('click', () => {
  if (currentQr) printCard(currentQr, state);
});

// Patients de test fictifs (libellé traduit via data-i18n)
SAMPLES.forEach((s, i) => {
  const o = document.createElement('option');
  o.value = i;
  o.dataset.i18n = s.labelKey;
  $('sel-sample').append(o);
});

function loadSample(index) {
  const s = SAMPLES[index] || SAMPLES[0];
  loadIntoForm({ ...structuredClone(s.dossier), updated: utcStamp() });
  $('sel-sample').value = SAMPLES.indexOf(s);
  toast(t('demo.loaded', { name: `${s.dossier.firstName} ${s.dossier.lastName}` }));
}

$('btn-sample').addEventListener('click', () => {
  if (hasData(state) && !confirm(t('demo.confirmReplace'))) return;
  loadSample(+$('sel-sample').value);
});

$('btn-clear').addEventListener('click', () => {
  if (!confirm(t('demo.confirmClear'))) return;
  clearDossier();
  clearDocuments();
  loadIntoForm(emptyDossier());
});

// Bouton flottant (téléphone) -> aller au QR
$('fab-qr').addEventListener('click', () => $('panel').scrollIntoView({ behavior: 'smooth' }));

// ---------------------------------------------------------------------
// Installation (icône sur l'écran d'accueil) et mode hors ligne
// ---------------------------------------------------------------------
let installPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installPrompt = e;
  $('btn-install').hidden = false;
});
$('btn-install').addEventListener('click', async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  $('btn-install').hidden = true;
});
window.addEventListener('appinstalled', () => toast(t('app.installed')));

let swRegistration = null;
if ('serviceWorker' in navigator && window.isSecureContext) {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker
    .register('sw.js')
    .then((reg) => {
      swRegistration = reg;
      reg.update(); // vérifie à chaque ouverture s'il existe une nouvelle version
    })
    .catch(() => {
      /* le mode hors ligne n'est pas disponible, l'appli fonctionne quand même */
    });
  // Nouvelle version installée -> on recharge une fois pour l'afficher
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    location.reload();
  });
}

// Bouton "Mettre à jour" (pied de page)
$('btn-update').addEventListener('click', async () => {
  toast(t('app.checkingUpdate'));
  try {
    await swRegistration?.update();
  } catch {
    /* hors ligne : on recharge quand même */
  }
  location.reload();
});

// Quand l'appli revient au premier plan (téléphone), on vérifie aussi
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') swRegistration?.update().catch(() => {});
});

// ---------------------------------------------------------------------
// Démarrage
// ---------------------------------------------------------------------
$('app-version').textContent = `· v${APP_VERSION}`;
// Sur iPhone / iPad : aide "fond d'écran" propre à iOS (Photos -> Utiliser en fond d'écran)
if (isIOS()) $('wallpaper-help').dataset.i18nHtml = 'wallpaper.helpIos';
applyTranslations(); // textes de la page dans la langue choisie
setupLanguageMenu();
setupForm(form, onFormChange);
if (!state.updated) state.updated = utcStamp();
fillForm(form, state);
refresh();
window.addEventListener('resize', debounce(refresh, 200));
// Police intégrée chargée : on redessine (fond d'écran) avec elle
document.fonts?.ready.then(() => refresh());

// Rubriques repliables + liseré latéral de raccourcis, puis cadenas (lecture seule)
const panelCard = (key) => document.querySelector(`#panel h2[data-i18n="${key}"]`)?.closest('.card');
setupSections({ form, panelCards: [panelCard('qr.title'), panelCard('wallpaper.title'), panelCard('send.title'), panelCard('transfer.title')] });
setupLock({ form, toast });
// Envoyer mon dossier médical : PDF complet (synthèse anglaise + dossier + photos) par e-mail
setupSendDossier({ getState: () => state, toast, flush: () => onFormChange.flush() });
// Maladie rare : liste Orphanet intégrée (suggestions, code ORPHA, lien vers la fiche)
setupRareDisease();
// Champs à taper : lettres latines uniquement (le QR est en ASCII)
const latinGuard = setupLatinGuard({ form, toast });
latinGuard.recheck();

// Heure fiable : synchronisation avec l'heure UTC du serveur
syncClock().then(() => renderUpdatedBanner());
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') syncClockIfStale().then(() => renderUpdatedBanner());
});

// Ajout d'un médicament en scannant sa boîte (téléphone / tablette uniquement)
setupMedCamera({
  toast,
  onDrug: (p) => {
    // On réutilise une ligne vide s'il y en a une, sinon on en ajoute une
    const empty = [...document.querySelectorAll('#med-list .row')].find(
      (r) => !r.querySelector('[data-k="name"]').value.trim(),
    );
    empty?.remove();
    addMedRow({ name: p.name, dose: p.strength, inn: p.inn }).scrollIntoView({ block: 'center' });
    onFormChange();
  },
});

// Base des médicaments belges (SAM) : chargée en arrière-plan
function showDrugDbInfo() {
  const m = drugDbMeta();
  $('med-db-info').textContent = m
    ? t('meds.dbInfo', { count: m.count.toLocaleString(getLocale()), date: m.generated })
    : t('meds.dbUnavailable');
}
loadDrugDb().then((db) => {
  showDrugDbInfo();
  if (!db) return;
  refreshMedRows();
  // Les molécules trouvées sont enregistrées, sans changer la date de mise à jour
  const updated = state.updated;
  state = readForm(form);
  state.updated = updated;
  saveDossier(state);
  refresh();
});

// Liens de démonstration : .../?exemple (=1) … ?exemple=5 chargent un patient fictif
const sampleParam = new URLSearchParams(location.search).get('exemple');
if (sampleParam !== null) {
  const index = Math.max(1, parseInt(sampleParam, 10) || 1) - 1;
  const s = SAMPLES[index] || SAMPLES[0];
  const name = `${s.dossier.firstName} ${s.dossier.lastName}`;
  if (!hasData(state) || confirm(t('demo.confirmLink', { name }))) {
    loadSample(index);
  }
  // On retire "?exemple" de l'adresse : un rechargement ne redemande pas
  history.replaceState(null, '', location.pathname);
}

// ---------------------------------------------------------------------
// Changement de langue (menu "⋮") : tout est retraduit sur place.
// Les données saisies ne bougent pas, et le QR code reste identique
// (il est toujours écrit en anglais médical).
// ---------------------------------------------------------------------
onLanguageChange(() => {
  applyTranslations(); // textes fixes, listes, cases à cocher, exemples
  $('toast').hidden = true; // un message en cours est dans l'ancienne langue
  refreshMedRows(); // "→ Molécule : …" sous chaque médicament
  showDrugDbInfo();
  refresh(); // jauge, message d'erreur, aperçu du fond d'écran
});

// ---------------------------------------------------------------------
// Ne rien perdre en quittant
// - Le dossier est enregistré automatiquement sur l'appareil à chaque
//   modification ; on force l'enregistrement quand l'appli passe en
//   arrière-plan ou se ferme (sinon la toute dernière frappe pourrait
//   manquer).
// - Bouton "Retour" du téléphone : on ferme d'abord ce qui est ouvert
//   (QR plein écran, scanner…), puis on propose de créer un fichier de
//   sauvegarde avant de quitter.
// ---------------------------------------------------------------------
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') onFormChange.flush();
});
window.addEventListener('pagehide', () => onFormChange.flush());

if (hasData(state)) {
  persistAsked = true;
  requestPersistentStorage();
}

const exitDialog = $('dlg-exit');
let leaving = false;

/** Ajoute une étape dans l'historique : le prochain "Retour" reste dans QREDO. */
function armBackTrap() {
  if (!history.state?.qredoTrap) history.pushState({ qredoTrap: true }, '');
}

/** Ferme une fenêtre plein écran ouverte (QR, invitation, scanners). */
function closeOpenOverlay() {
  const ov = [...document.querySelectorAll('.overlay')].find((o) => !o.hidden);
  if (!ov) return false;
  (ov.querySelector('#btn-scan-close, #btn-medscan-close, #btn-doc-close, #btn-crop-cancel') || ov).click();
  return true;
}

function leaveApp() {
  if (history.state?.qredoTrap) {
    // On retire d'abord l'étape ajoutée par QREDO, puis on recule vraiment
    leaving = 'unwind';
    history.back();
    return;
  }
  leaving = true;
  history.back();
  // Appli installée : pas de page précédente, le prochain "Retour" ferme l'appli
  setTimeout(() => {
    leaving = false;
    toast(t('exit.pressAgain'));
  }, 400);
}

window.addEventListener('popstate', () => {
  if (leaving === 'unwind') {
    leaveApp();
    return;
  }
  if (leaving) return;
  if (exitDialog.open) {
    exitDialog.close();
    armBackTrap();
    return;
  }
  if (closeOpenOverlay()) {
    armBackTrap();
    return;
  }
  onFormChange.flush();
  // Rien à protéger, ou fichier de sauvegarde déjà à jour : on quitte sans rien demander
  if (!hasData(state) || backupUpToDate()) {
    leaveApp();
    return;
  }
  $('dlg-exit-backup').textContent = backupInfo();
  armBackTrap(); // un nouveau "Retour" pendant la question ferme la question, sans quitter
  exitDialog.showModal();
});

$('btn-exit-save').addEventListener('click', async () => {
  exitDialog.close();
  const res = await backupToFile();
  // Fichier réécrit : c'est fini, on quitte. Téléchargement (ancien navigateur) ou
  // annulation : on reste, le temps que le fichier arrive ; "Retour" pour quitter.
  if (res?.mode === 'file') leaveApp();
  else armBackTrap();
});
$('btn-exit-quit').addEventListener('click', () => {
  exitDialog.close();
  leaveApp();
});
$('btn-exit-stay').addEventListener('click', () => {
  exitDialog.close();
  armBackTrap();
});
exitDialog.addEventListener('cancel', () => armBackTrap()); // touche Échap (ordinateur)

// Retour sur la page depuis le cache du navigateur : on réarme
window.addEventListener('pageshow', (e) => {
  if (e.persisted) armBackTrap();
});
armBackTrap();
