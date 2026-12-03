// =====================================================================
// QREDO - Sauvegarde locale et fichier de sauvegarde
// ---------------------------------------------------------------------
// Les données restent DANS l'appareil (mémoire du navigateur).
// Rien n'est envoyé sur Internet. Le fichier .json permet de transférer
// ou de sauvegarder son dossier.
// =====================================================================

import { buildQrText, emptyDossier, medToEn } from './qr-text.js';
import { t } from '../i18n/i18n.js';
import { idbGet, idbPut } from './idb.js';
import { documentsSignature } from './documents.js';

const STORAGE_KEY = 'qredo.dossier.v1';
const FILE_FORMAT = 'QREDO-DOSSIER';
const BACKUP_KEY = 'qredo.lastBackup'; // date du dernier fichier de sauvegarde
export const BACKUP_FILE_NAME = 'QREDO-sauvegarde.json'; // fichier UNIQUE, réécrit à chaque sauvegarde

/** Complète un dossier partiel avec les champs manquants. */
export function normalizeDossier(d) {
  const base = emptyDossier();
  const out = { ...base, ...(d || {}) };
  out.contacts = [0, 1].map((i) => ({ ...base.contacts[i], ...((d && d.contacts && d.contacts[i]) || {}) }));
  for (const k of ['allergies', 'implants', 'conditions', 'meds', 'specialists', 'surgeries', 'disabilities', 'vaccines', 'insurances']) {
    if (!Array.isArray(out[k])) out[k] = [];
  }
  // "Malentendant" / "Malvoyant" : passés des maladies au handicap
  // "Cirrhose du foie" -> "Cirrhose" (remarque du Dr Bodson)
  out.conditions = out.conditions.map((c) => (c === 'LIVER CIRRHOSIS' ? 'CIRRHOSIS' : c));
  for (const code of ['HEARING IMPAIRED', 'VISUALLY IMPAIRED']) {
    if (out.conditions.includes(code)) {
      out.conditions = out.conditions.filter((c) => c !== code);
      if (!out.disabilities.includes(code)) out.disabilities.push(code);
    }
  }
  // Ancienne rubrique "Anticoagulants" (supprimée) : transférée dans les
  // médicaments, sans doublon, pour ne perdre aucune information
  if (Array.isArray(d?.anticoagulants) && d.anticoagulants.length) {
    const known = out.meds.map((m) => medToEn(m.name));
    for (const code of d.anticoagulants) {
      if (!known.includes(code)) out.meds.push({ name: code, dose: '' });
    }
  }
  delete out.anticoagulants;
  // Ancienne valeur "ANAPHYLAXIS" (retirée de la liste) -> "SEVERE"
  out.allergies = out.allergies.map((a) => (a.reaction === 'ANAPHYLAXIS' ? { ...a, reaction: 'SEVERE' } : a));
  return out;
}

export function loadDossier() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? normalizeDossier(JSON.parse(raw)) : emptyDossier();
  } catch {
    return emptyDossier();
  }
}

export function saveDossier(d) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
}

export function clearDossier() {
  localStorage.removeItem(STORAGE_KEY);
}

/**
 * Demande au navigateur de ne JAMAIS effacer les données de QREDO pour
 * faire de la place. Sans cette demande, la mémoire du navigateur est
 * "au mieux" : elle peut être vidée quand le téléphone manque d'espace.
 * Chrome accepte sans rien demander (appli installée) ; Firefox pose la question.
 * @returns {Promise<boolean|null>} true = protégé, false = refusé, null = non disponible
 */
export async function requestPersistentStorage() {
  try {
    if (!navigator.storage?.persist) return null;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return null;
  }
}

/** Empreinte du contenu du dossier (hors date) : sert à savoir si le fichier de sauvegarde est à jour. */
export function dossierFingerprint(d) {
  const { updated, ...content } = d || {};
  const text = JSON.stringify(content);
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
  return `${text.length}-${h.toString(36)}`;
}

/** Dernier fichier de sauvegarde créé : { at: date ISO, fp: empreinte du dossier } ou null. */
export function lastBackup() {
  try {
    const b = JSON.parse(localStorage.getItem(BACKUP_KEY) || 'null');
    return b?.at ? b : null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------
// Sauvegarde sur le téléphone, sans droits administrateur
// 1. DOSSIER "QREDO" (Chrome Android 132+, Chrome / Edge ordinateur) :
//      QREDO/QREDO-sauvegarde.json   la fiche + la liste des documents
//      QREDO/documents/*.jpg         les photos (radios, ECG…)
//    Choisi une fois (ex. dans Documents) ; ensuite réécrit à chaque fois.
// 2. Sinon FICHIER UNIQUE QREDO-sauvegarde.json (sans les photos).
// 3. Sinon téléchargement classique (dossier Download).
// ---------------------------------------------------------------------
export const canWriteSameFile = () => typeof window !== 'undefined' && 'showSaveFilePicker' in window;
export const canUseFolder = () => typeof window !== 'undefined' && 'showDirectoryPicker' in window;
export const FOLDER_NAME = 'QREDO';

/** Ce qu'on garde d'un document dans le fichier, en plus de l'image. */
const docMeta = ({ id, num, type, date, note, file, w, h, added }) => ({ id, num, type, date, note, file, w, h, added });

/** Image -> texte base64 : copie EXACTE des octets du JPEG (aucune perte de qualité ni de couleur). */
function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] || '');
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}
/** Texte base64 -> image (restauration). */
async function base64ToBlob(data, mime = 'image/jpeg') {
  return (await fetch(`data:${mime};base64,${data}`)).blob();
}

/**
 * Contenu du fichier de sauvegarde (FICHIER MAÎTRE, version 2) :
 * le dossier complet + le texte du QR (lisible) + les documents AVEC leurs photos.
 * Les photos sont dans le fichier : une restauration remet tout, sans autre question.
 * @param {object} d dossier
 * @param {object[]} documents liste des documents
 * @param {Function} [getImages] (id) -> { image: Blob }
 */
async function backupBlob(d, documents = [], getImages) {
  const docs = [];
  for (const doc of documents) {
    const imgs = getImages ? await getImages(doc.id) : null;
    const entry = docMeta(doc);
    if (imgs?.image) {
      entry.mime = imgs.image.type || 'image/jpeg';
      entry.data = await blobToBase64(imgs.image); // une photo à la fois (petits téléphones)
    }
    docs.push(entry);
  }
  const payload = {
    format: FILE_FORMAT,
    version: 2,
    exported: new Date().toISOString(),
    qrText: buildQrText(d).split(/\r?\n/),
    dossier: d,
    documents: docs,
  };
  return new Blob([JSON.stringify(payload, null, 1)], { type: 'application/json' });
}

// Consigne affichée juste avant une fenêtre de choix d'Android (voir setBeforePick)
let beforePick = null;
/**
 * @param {(kind: 'file'|'folder') => Promise<boolean>} fn appelée avant d'ouvrir la fenêtre de choix ;
 *   false = l'utilisateur renonce. Elle doit se terminer par un clic (le navigateur l'exige).
 */
export function setBeforePick(fn) {
  beforePick = fn;
}
async function confirmPick(kind) {
  if (beforePick && !(await beforePick(kind))) throw new DOMException('Annulé', 'AbortError');
}

// "Liens" vers le fichier ou le dossier choisi, gardés dans la base interne
const getHandle = (key) => idbGet('kv', key).catch(() => null);
const setHandle = (key, h) => idbPut('kv', key, h).catch(() => {});

/** Empreinte fiche + documents : la sauvegarde est-elle à jour ? */
export function backupFingerprint(d, documents = []) {
  return `${dossierFingerprint(d)}#${documentsSignature(documents)}`;
}

function markBackup(d, documents, name) {
  try {
    localStorage.setItem(BACKUP_KEY, JSON.stringify({ at: new Date().toISOString(), fp: backupFingerprint(d, documents), name }));
  } catch {
    /* mémoire indisponible : le fichier est quand même créé */
  }
}

/** Autorisation d'écrire (Chrome la redemande d'une séance à l'autre). Doit suivre un clic. */
async function ensurePermission(h) {
  if ((await h.queryPermission({ mode: 'readwrite' })) === 'granted') return true;
  return (await h.requestPermission({ mode: 'readwrite' })) === 'granted';
}

async function writeFile(dir, name, blob) {
  const fh = await dir.getFileHandle(name, { create: true });
  const w = await fh.createWritable(); // remplace tout le contenu
  await w.write(blob);
  await w.close();
}

/** Le dossier QREDO choisi (ou à choisir). Si l'utilisateur choisit "Documents", on y crée "QREDO". */
async function qredoFolder(choose) {
  let dir = choose ? null : await getHandle('backupDir');
  if (dir && !(await ensurePermission(dir))) dir = null;
  if (!dir) {
    await confirmPick('folder');
    const picked = await window.showDirectoryPicker({ id: 'qredo', mode: 'readwrite', startIn: 'documents' });
    dir = picked.name === FOLDER_NAME ? picked : await picked.getDirectoryHandle(FOLDER_NAME, { create: true });
    await setHandle('backupDir', dir);
  }
  return dir;
}

/** Un dossier QREDO a-t-il déjà été choisi ? (sans rien demander) */
export async function hasBackupFolder() {
  return canUseFolder() && !!(await getHandle('backupDir'));
}

async function saveToFolder(d, documents, getImages, choose) {
  const dir = await qredoFolder(choose);
  const docsDir = await dir.getDirectoryHandle('documents', { create: true });
  for (const doc of documents) {
    // Les images ne changent jamais : on n'écrit que celles qui manquent
    try {
      await docsDir.getFileHandle(doc.file);
      continue;
    } catch {
      /* absente : on l'écrit */
    }
    const imgs = await getImages(doc.id);
    if (imgs?.image) await writeFile(docsDir, doc.file, imgs.image);
  }
  await writeFile(dir, BACKUP_FILE_NAME, await backupBlob(d, documents, getImages));
  const name = `${FOLDER_NAME}/${BACKUP_FILE_NAME}`;
  markBackup(d, documents, name);
  return { mode: 'folder', name, count: documents.length };
}

async function pickBackupFile() {
  await confirmPick('file');
  const h = await window.showSaveFilePicker({
    suggestedName: BACKUP_FILE_NAME,
    startIn: 'documents',
    types: [{ description: 'QREDO', accept: { 'application/json': ['.json'] } }],
  });
  await setHandle('backupHandle', h);
  return h;
}

/**
 * Enregistre la sauvegarde : dans le dossier QREDO s'il est choisi (ou si folder=true),
 * sinon dans le fichier unique. À appeler depuis un clic.
 * @param {object} d dossier
 * @param {{choose?: boolean, folder?: boolean, documents?: object[], getImages?: Function}} opts
 *   choose = choisir un autre emplacement ; folder = utiliser / créer le dossier QREDO
 * @returns {Promise<{mode: 'folder'|'file'|'download', name: string, count?: number}|null>} null = annulé
 */
export async function saveBackupFile(d, { choose = false, folder = false, documents = [], getImages } = {}) {
  try {
    if (canUseFolder() && (folder || (await getHandle('backupDir')))) {
      return await saveToFolder(d, documents, getImages, choose || (folder && !(await getHandle('backupDir'))));
    }
  } catch (err) {
    if (err?.name === 'AbortError') return null; // l'utilisateur a annulé
    /* dossier inaccessible : fichier unique ci-dessous */
  }
  const blob = await backupBlob(d, documents, getImages);
  if (canWriteSameFile()) {
    try {
      let h = choose ? null : await getHandle('backupHandle');
      if (h && !(await ensurePermission(h))) h = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        if (!h) h = await pickBackupFile();
        try {
          const w = await h.createWritable();
          await w.write(blob);
          await w.close();
          markBackup(d, documents, h.name);
          return { mode: 'file', name: h.name };
        } catch (err) {
          if (err?.name === 'AbortError') throw err;
          h = null; // fichier supprimé ou déplacé entre-temps : on redemande l'emplacement
        }
      }
    } catch (err) {
      if (err?.name === 'AbortError') return null;
      /* autre problème : téléchargement classique ci-dessous */
    }
  }
  downloadBlob(blob, BACKUP_FILE_NAME);
  markBackup(d, documents, BACKUP_FILE_NAME);
  return { mode: 'download', name: BACKUP_FILE_NAME };
}

/**
 * Relit un dossier QREDO (nouveau téléphone, données effacées…).
 * L'utilisateur peut choisir le dossier QREDO lui-même ou celui qui le contient.
 * @returns {Promise<{dossier: object, items: Array<{meta, blob}>, missing: number}|null>} null = annulé
 */
export async function readBackupFolder() {
  let picked;
  try {
    picked = await window.showDirectoryPicker({ id: 'qredo', mode: 'readwrite', startIn: 'documents' });
  } catch (err) {
    if (err?.name === 'AbortError') return null;
    throw err;
  }
  let dir = picked;
  let fileHandle;
  try {
    fileHandle = await dir.getFileHandle(BACKUP_FILE_NAME);
  } catch {
    try {
      dir = await picked.getDirectoryHandle(FOLDER_NAME);
      fileHandle = await dir.getFileHandle(BACKUP_FILE_NAME);
    } catch {
      throw new Error(t('docs.folderNotFound'));
    }
  }
  let data = null;
  try {
    data = JSON.parse(await (await fileHandle.getFile()).text());
  } catch {
    /* fichier illisible : message ci-dessous */
  }
  if (data?.format !== FILE_FORMAT || !data.dossier) throw new Error(t('import.notBackup'));
  const metas = Array.isArray(data.documents) ? data.documents : [];
  const items = [];
  const docsDir = await dir.getDirectoryHandle('documents').catch(() => null);
  for (const meta of metas) {
    try {
      // Photo intégrée au fichier (version 2) ; sinon fichier du dossier documents/
      const blob = meta.data ? await base64ToBlob(meta.data, meta.mime) : await (await docsDir.getFileHandle(meta.file)).getFile();
      items.push({ meta, blob });
    } catch {
      /* image absente : on continue avec les autres */
    }
  }
  await setHandle('backupDir', dir); // les prochaines sauvegardes iront dans ce dossier
  return { dossier: normalizeDossier(data.dossier), items, missing: metas.length - items.length };
}

export const canOpenFile = () => typeof window !== 'undefined' && 'showOpenFilePicker' in window;

/**
 * Choisir et relire un fichier de sauvegarde (Chrome 132+). Ce fichier devient
 * celui des sauvegardes suivantes : il sera RÉÉCRIT, sans créer de copie « (1) ».
 * @returns {Promise<{dossier, items, hasPhotos, missing}|null>} null si l'utilisateur a annulé
 */
export async function openBackupFile() {
  let h;
  try {
    [h] = await window.showOpenFilePicker({
      id: 'qredo-file',
      startIn: 'downloads',
      multiple: false,
      types: [{ description: 'QREDO', accept: { 'application/json': ['.json'] } }],
    });
  } catch (err) {
    if (err?.name === 'AbortError') return null;
    throw err;
  }
  const backup = await importBackupFile(await h.getFile());
  if (!(await getHandle('backupDir'))) await setHandle('backupHandle', h);
  return backup;
}

/**
 * Lit un fichier de sauvegarde complet : la fiche ET les photos qu'il contient.
 * @returns {Promise<{dossier: object, items: Array<{meta, blob}>, hasPhotos: boolean, missing: number}>}
 *   hasPhotos = le fichier contient des photos (version 2) : elles remplacent celles de l'appareil
 */
export async function importBackupFile(file) {
  let data = null;
  try {
    data = JSON.parse(await file.text());
  } catch {
    /* pas du JSON : même message ci-dessous */
  }
  if (data?.format !== FILE_FORMAT || !data.dossier) throw new Error(t('import.notBackup'));
  const withData = (Array.isArray(data.documents) ? data.documents : []).filter((m) => m.data);
  const items = [];
  for (const meta of withData) {
    try {
      items.push({ meta, blob: await base64ToBlob(meta.data, meta.mime) });
    } catch {
      /* photo illisible : on continue avec les autres */
    }
  }
  return { dossier: normalizeDossier(data.dossier), items, hasPhotos: withData.length > 0, missing: withData.length - items.length };
}

/** Lit un fichier .json choisi par l'utilisateur (la fiche seulement). */
export async function importDossierFile(file) {
  let data = null;
  try {
    data = JSON.parse(await file.text());
  } catch {
    /* pas du JSON : même message ci-dessous */
  }
  if (data?.format !== FILE_FORMAT || !data.dossier) {
    throw new Error(t('import.notBackup'));
  }
  return normalizeDossier(data.dossier);
}

export function today() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
