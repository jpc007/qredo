// =====================================================================
// QREDO - Documents médicaux (radiographies, ECG, analyses…)
// ---------------------------------------------------------------------
// - La LISTE (type, date, note, nom de fichier) est gardée en texte
//   (localStorage) : petite, lue instantanément.
// - Les IMAGES sont dans la base interne (IndexedDB, magasin "docs").
// - Les photos sont réduites (2000 px max, JPEG) : 300 à 600 Ko chacune,
//   traitées une par une pour ménager les petits téléphones.
// Les documents ne vont JAMAIS dans le QR code (trop gros) : ils restent
// sur le téléphone et dans le dossier de sauvegarde QREDO.
// =====================================================================

import { idbDelete, idbGet, idbPut, idbClear } from './idb.js';

const LIST_KEY = 'qredo.documents.v1';
const MAX_SIDE = 2000; // pixels, côté le plus long de l'image gardée
const THUMB_SIDE = 320; // vignette
export const DOC_TYPES = ['XRAY', 'CT_MRI', 'ECG', 'BLOOD_TEST', 'REPORT', 'PRESCRIPTION', 'BLOOD_CARD', 'VACCINATION', 'INSURANCE', 'OTHER'];

const listeners = new Set();
/** Prévenir quand la liste change (affichage, date de sauvegarde…). */
export function onDocumentsChange(fn) {
  listeners.add(fn);
}
const emit = () => listeners.forEach((fn) => fn());

// ------------------------------ Liste ------------------------------
/** @returns {Array<{id, type, date, note, file, w, h, added}>} du plus récent au plus ancien */
export function listDocuments() {
  try {
    const list = JSON.parse(localStorage.getItem(LIST_KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}
function saveList(list) {
  list.sort((a, b) => String(b.date || b.added).localeCompare(String(a.date || a.added)));
  localStorage.setItem(LIST_KEY, JSON.stringify(list));
  emit();
}

/** Signature courte de la liste : sert à savoir si la sauvegarde est à jour. */
export function documentsSignature(list = listDocuments()) {
  return list.map((d) => [d.id, d.type, d.date, d.note].join('|')).join(';');
}

// ------------------------------ Images ------------------------------
/** Ouvre une image (fichier ou blob) en tenant compte de l'orientation de la photo. */
export async function decodeImage(blob) {
  try {
    return await createImageBitmap(blob, { imageOrientation: 'from-image' });
  } catch {
    // Anciens navigateurs : passage par une balise <img>
    const url = URL.createObjectURL(blob);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }
}

/** Dessine une image réduite (côté max) et renvoie un JPEG. */
export async function toJpeg(source, maxSide, quality = 0.85) {
  const w0 = source.width || source.naturalWidth;
  const h0 = source.height || source.naturalHeight;
  const k = Math.min(1, maxSide / Math.max(w0, h0));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w0 * k));
  canvas.height = Math.max(1, Math.round(h0 * k));
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', quality));
  const out = { blob, w: canvas.width, h: canvas.height };
  canvas.width = canvas.height = 0; // libère la mémoire tout de suite (petits téléphones)
  return out;
}

const pad = (n) => String(n).padStart(2, '0');
function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// Nom des photos : QREDO_photo_001_RX_2024-04-02.jpg
// - « QREDO_photo » : on les repère d'un coup d'œil parmi les photos du téléphone ;
// - numéro attribué à la création, jamais réutilisé ni changé ;
// - type et date : on sait ce que c'est sans ouvrir le fichier.
const COUNTER_KEY = 'qredo.docCounter';
const TYPE_CODE = {
  XRAY: 'RX',
  CT_MRI: 'SCANNER-IRM',
  ECG: 'ECG',
  BLOOD_TEST: 'ANALYSE',
  REPORT: 'RAPPORT',
  PRESCRIPTION: 'ORDONNANCE',
  BLOOD_CARD: 'GROUPE-SANGUIN',
  VACCINATION: 'VACCINS',
  INSURANCE: 'ASSURANCE',
  OTHER: 'AUTRE',
};
function nextNumber(list) {
  const used = Math.max(0, ...list.map((d) => d.num || 0), Number(localStorage.getItem(COUNTER_KEY)) || 0);
  localStorage.setItem(COUNTER_KEY, String(used + 1));
  return used + 1;
}
function fileNameFor(doc) {
  const num = String(doc.num || 0).padStart(3, '0');
  return `QREDO_photo_${num}_${TYPE_CODE[doc.type] || 'AUTRE'}_${doc.date || doc.added.slice(0, 10)}.jpg`;
}

// Documents créés avant la numérotation : on leur donne un numéro (du plus ancien au plus récent)
(function numberOldDocuments() {
  try {
    const list = listDocuments();
    if (!list.some((d) => !d.num)) return;
    for (const d of [...list].sort((a, b) => String(a.added).localeCompare(String(b.added)))) {
      if (!d.num) d.num = nextNumber(list);
      d.file = fileNameFor(d);
    }
    localStorage.setItem(LIST_KEY, JSON.stringify(list));
  } catch {
    /* mémoire indisponible : rien à faire */
  }
})();

/**
 * Ajoute un document à partir d'une image (photo, fichier, ou image recadrée).
 * @param {Blob|ImageBitmap|HTMLCanvasElement} source
 * @param {{type?: string, date?: string, note?: string}} info
 */
export async function addDocument(source, info = {}) {
  const img = source instanceof Blob ? await decodeImage(source) : source;
  const image = await toJpeg(img, MAX_SIDE, 0.85);
  const thumb = await toJpeg(img, THUMB_SIDE, 0.7);
  if (source instanceof Blob) img.close?.();
  const list = listDocuments();
  const doc = {
    id: newId(),
    num: nextNumber(list),
    type: DOC_TYPES.includes(info.type) ? info.type : 'OTHER',
    date: info.date || todayIso(),
    note: info.note || '',
    w: image.w,
    h: image.h,
    added: new Date().toISOString(),
  };
  doc.file = fileNameFor(doc);
  await idbPut('docs', doc.id, { image: image.blob, thumb: thumb.blob });
  saveList([doc, ...list]);
  return doc;
}

/** Change le type, la date ou la note (l'image ne bouge pas). */
export function updateDocument(id, changes) {
  const list = listDocuments();
  const doc = list.find((d) => d.id === id);
  if (!doc) return;
  Object.assign(doc, changes);
  doc.file = fileNameFor(doc);
  saveList(list);
}

export async function deleteDocument(id) {
  await idbDelete('docs', id);
  saveList(listDocuments().filter((d) => d.id !== id));
}

/** @returns {Promise<{image: Blob, thumb: Blob}|undefined>} */
export const getDocumentImages = (id) => idbGet('docs', id);

/**
 * Remplace TOUS les documents (restauration depuis un dossier QREDO).
 * @param {Array<{meta: object, blob: Blob}>} items
 */
export async function replaceAllDocuments(items) {
  await idbClear('docs');
  const list = [];
  for (const { meta, blob } of items) {
    let thumb;
    try {
      const img = await decodeImage(blob);
      thumb = await toJpeg(img, THUMB_SIDE, 0.7);
      img.close?.();
    } catch {
      continue; // image illisible : on passe aux suivantes
    }
    const doc = { ...meta, id: meta.id || newId(), type: DOC_TYPES.includes(meta.type) ? meta.type : 'OTHER' };
    delete doc.data; // l'image elle-même ne va pas dans la liste
    delete doc.mime;
    if (!doc.num) doc.num = nextNumber(list);
    doc.file = fileNameFor(doc);
    await idbPut('docs', doc.id, { image: blob, thumb: thumb.blob });
    list.push(doc);
  }
  saveList(list);
}

/** Efface tous les documents (bouton "Tout effacer"). */
export async function clearDocuments() {
  await idbClear('docs');
  saveList([]);
}
