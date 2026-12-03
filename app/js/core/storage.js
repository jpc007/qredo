// =====================================================================
// QREDO - Sauvegarde locale et fichier de sauvegarde
// ---------------------------------------------------------------------
// Les données restent DANS l'appareil (mémoire du navigateur).
// Rien n'est envoyé sur Internet. Le fichier .json permet de transférer
// ou de sauvegarder son dossier.
// =====================================================================

import { buildQrText, emptyDossier, medToEn } from './qr-text.js';
import { t } from '../i18n/i18n.js';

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
// Fichier de sauvegarde UNIQUE
// Chrome Android (version 132 et plus) et Chrome / Edge sur ordinateur :
// l'utilisateur choisit UNE fois l'emplacement (ex. Documents ou Download,
// dans la mémoire partagée du téléphone, sans droits administrateur) ;
// ensuite chaque sauvegarde RÉÉCRIT ce même fichier.
// Autres navigateurs : téléchargement classique (dossier Download).
// ---------------------------------------------------------------------
export const canWriteSameFile = () => typeof window !== 'undefined' && 'showSaveFilePicker' in window;

/** Contenu du fichier : le dossier complet + le texte du QR (lisible par un humain). */
function backupBlob(d) {
  const payload = {
    format: FILE_FORMAT,
    version: 1,
    exported: new Date().toISOString(),
    qrText: buildQrText(d).split(/\r?\n/),
    dossier: d,
  };
  return new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
}

// Petit coffre IndexedDB : garde le "lien" vers le fichier choisi
function idb(mode, fn) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('qredo', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('kv');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction('kv', mode);
      const req = fn(tx.objectStore('kv'));
      tx.oncomplete = () => resolve(req?.result);
      tx.onerror = () => reject(tx.error);
    };
  });
}
const getBackupHandle = () => idb('readonly', (st) => st.get('backupHandle')).catch(() => null);
const setBackupHandle = (h) => idb('readwrite', (st) => st.put(h, 'backupHandle')).catch(() => {});

function markBackup(d, name) {
  try {
    localStorage.setItem(BACKUP_KEY, JSON.stringify({ at: new Date().toISOString(), fp: dossierFingerprint(d), name }));
  } catch {
    /* mémoire indisponible : le fichier est quand même créé */
  }
}

async function pickBackupFile() {
  const h = await window.showSaveFilePicker({
    suggestedName: BACKUP_FILE_NAME,
    startIn: 'documents',
    types: [{ description: 'QREDO', accept: { 'application/json': ['.json'] } }],
  });
  await setBackupHandle(h);
  return h;
}

/**
 * Enregistre le dossier dans le fichier de sauvegarde unique.
 * À appeler depuis un clic (le navigateur l'exige pour choisir / autoriser le fichier).
 * @param {object} d dossier
 * @param {{choose?: boolean}} opts choose = choisir un autre emplacement
 * @returns {Promise<{mode: 'file'|'download', name: string}|null>} null = annulé par l'utilisateur
 */
export async function saveBackupFile(d, { choose = false } = {}) {
  const blob = backupBlob(d);
  if (canWriteSameFile()) {
    try {
      let h = choose ? null : await getBackupHandle();
      if (h && (await h.queryPermission({ mode: 'readwrite' })) !== 'granted') {
        if ((await h.requestPermission({ mode: 'readwrite' })) !== 'granted') h = null;
      }
      for (let attempt = 0; attempt < 2; attempt++) {
        if (!h) h = await pickBackupFile();
        try {
          const w = await h.createWritable(); // remplace tout le contenu du fichier
          await w.write(blob);
          await w.close();
          markBackup(d, h.name);
          return { mode: 'file', name: h.name };
        } catch (err) {
          if (err?.name === 'AbortError') throw err;
          h = null; // fichier supprimé ou déplacé entre-temps : on redemande l'emplacement
        }
      }
    } catch (err) {
      if (err?.name === 'AbortError') return null; // l'utilisateur a annulé
      /* autre problème : téléchargement classique ci-dessous */
    }
  }
  downloadBlob(blob, BACKUP_FILE_NAME);
  markBackup(d, BACKUP_FILE_NAME);
  return { mode: 'download', name: BACKUP_FILE_NAME };
}

/** Lit un fichier .json choisi par l'utilisateur. */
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
