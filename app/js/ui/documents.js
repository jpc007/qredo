// =====================================================================
// QREDO - Rubrique "Mes documents médicaux"
// ---------------------------------------------------------------------
// - Photographier un document (appareil photo du téléphone : marche sur
//   tous les téléphones, meilleure qualité) ou importer une image.
// - Fiche du document : type, date (sélecteur à flèches), note.
// - Vignettes, affichage plein écran (double appui = zoom), modifier,
//   supprimer.
// - Sauvegarde / restauration du dossier QREDO (fiche + photos).
// =====================================================================

import {
  DOC_TYPES,
  addDocument,
  deleteDocument,
  getDocumentImages,
  listDocuments,
  onDocumentsChange,
  updateDocument,
} from '../core/documents.js';
import { canUseFolder, hasBackupFolder } from '../core/storage.js';
import { getLocale, onLanguageChange, t } from '../i18n/i18n.js';
import { setupDateSpinner } from './date-spinner.js';
import { openCropEditor } from './crop-editor.js';

const $ = (id) => document.getElementById(id);

/**
 * @param {{toast: Function, onSaveFolder: Function, onRestoreFolder: Function}} hooks
 */
export function setupDocuments({ toast, onSaveFolder, onRestoreFolder }) {
  const card = $('docs-card');
  const list = $('doc-list');
  const dlg = $('dlg-doc');
  const viewer = $('overlay-doc');
  let urls = []; // adresses temporaires des vignettes (libérées à chaque affichage)
  let editing = null; // { id } (modification) ou { file } (nouveau document)
  let viewing = null; // document affiché en plein écran
  let viewUrl = null;

  // Les champs de cette rubrique ne font pas partie de la fiche du QR :
  // on évite que le formulaire les prenne pour une modification de la fiche.
  for (const ev of ['input', 'change']) card.addEventListener(ev, (e) => e.stopPropagation());

  // Liste des types dans la fiche du document
  const typeSel = $('doc-type');
  function fillTypes() {
    const cur = typeSel.value;
    typeSel.innerHTML = '';
    for (const code of DOC_TYPES) typeSel.append(new Option(t(`doctype.${code}`), code));
    typeSel.value = cur || 'XRAY';
  }
  setupDateSpinner($('doc-date'), { defaultYear: new Date().getFullYear() });

  // -------------------------- Ajouter --------------------------
  $('btn-doc-photo').addEventListener('click', () => $('doc-file-camera').click());
  $('btn-doc-import').addEventListener('click', () => $('doc-file-import').click());
  for (const id of ['doc-file-camera', 'doc-file-import']) {
    $(id).addEventListener('change', async (e) => {
      const file = e.target.files[0];
      e.target.value = ''; // permet de reprendre la même photo
      if (!file) return;
      // Cadrage : coins proposés, ajustables, image redressée (ou photo entière)
      const framed = await openCropEditor(file);
      if (framed) openEditor({ file: framed });
    });
  }

  // ----------------------- Fiche du document -----------------------
  function openEditor(target) {
    editing = target;
    fillTypes();
    const doc = target.id ? listDocuments().find((d) => d.id === target.id) : null;
    typeSel.value = doc?.type || 'XRAY';
    $('doc-date').value = doc?.date || isoToday();
    $('doc-date').dispatchEvent(new Event('qredo:sync'));
    $('doc-note').value = doc?.note || '';
    const img = $('doc-preview');
    if (target.file) setPreview(img, URL.createObjectURL(target.file));
    else getDocumentImages(target.id).then((x) => x && setPreview(img, URL.createObjectURL(x.thumb)));
    dlg.showModal();
  }
  function setPreview(img, url) {
    if (img.src.startsWith('blob:')) URL.revokeObjectURL(img.src);
    if (url) img.src = url;
    else img.removeAttribute('src');
  }

  $('btn-doc-cancel').addEventListener('click', () => dlg.close());
  dlg.addEventListener('close', () => {
    setPreview($('doc-preview'), '');
    editing = null;
  });
  $('btn-doc-save').addEventListener('click', async () => {
    const info = { type: typeSel.value, date: $('doc-date').value, note: $('doc-note').value.trim() };
    const target = editing;
    dlg.close();
    if (!target) return;
    if (target.id) {
      updateDocument(target.id, info);
      toast(t('docs.updated'));
      return;
    }
    toast(t('docs.processing'));
    try {
      await addDocument(target.file, info);
      toast(t('docs.added'));
    } catch {
      toast(t('docs.error'));
    }
  });

  // -------------------------- Affichage --------------------------
  function render() {
    urls.forEach((u) => URL.revokeObjectURL(u));
    urls = [];
    list.innerHTML = '';
    const docs = listDocuments();
    $('doc-empty').hidden = docs.length > 0;
    const fmt = new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium' });
    for (const doc of docs) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'doc-thumb';
      const img = document.createElement('img');
      img.alt = '';
      img.loading = 'lazy';
      const label = document.createElement('span');
      label.className = 'doc-thumb__label';
      label.textContent = t(`doctype.${doc.type}`);
      const date = document.createElement('small');
      date.textContent = doc.date ? fmt.format(new Date(`${doc.date}T12:00:00`)) : '';
      b.append(img, label, date);
      b.addEventListener('click', () => openViewer(doc.id));
      list.append(b);
      getDocumentImages(doc.id).then((x) => {
        if (!x?.thumb) return;
        const u = URL.createObjectURL(x.thumb);
        urls.push(u);
        img.src = u;
      });
    }
    renderFolderInfo();
  }

  async function renderFolderInfo() {
    const info = $('doc-folder-info');
    const supported = canUseFolder();
    $('btn-doc-folder-save').hidden = !supported;
    $('btn-doc-folder-restore').hidden = !supported;
    if (!supported) info.textContent = t('docs.folderUnsupported');
    else info.textContent = (await hasBackupFolder()) ? t('docs.folderSet') : t('docs.folderNone');
  }

  $('btn-doc-folder-save').addEventListener('click', () => onSaveFolder().then(renderFolderInfo));
  $('btn-doc-folder-restore').addEventListener('click', () => onRestoreFolder().then(renderFolderInfo));

  // ------------------------- Plein écran -------------------------
  async function openViewer(id) {
    const doc = listDocuments().find((d) => d.id === id);
    if (!doc) return;
    viewing = doc;
    const x = await getDocumentImages(id);
    if (!x?.image) return toast(t('docs.error'));
    if (viewUrl) URL.revokeObjectURL(viewUrl);
    viewUrl = URL.createObjectURL(x.image);
    const img = $('doc-view-img');
    img.src = viewUrl;
    viewer.classList.remove('is-zoomed');
    const fmt = new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium' });
    $('doc-view-title').textContent = [t(`doctype.${doc.type}`), doc.date ? fmt.format(new Date(`${doc.date}T12:00:00`)) : '', doc.note]
      .filter(Boolean)
      .join(' · ');
    viewer.hidden = false;
  }
  function closeViewer() {
    viewer.hidden = true;
    $('doc-view-img').removeAttribute('src');
    if (viewUrl) URL.revokeObjectURL(viewUrl);
    viewUrl = null;
    viewing = null;
  }
  // Double appui (ou double clic) : taille réelle / ajusté à l'écran
  let lastTap = 0;
  $('doc-view-img').addEventListener('pointerup', () => {
    const now = Date.now();
    if (now - lastTap < 350) viewer.classList.toggle('is-zoomed');
    lastTap = now;
  });
  $('btn-doc-close').addEventListener('click', closeViewer);
  $('btn-doc-edit').addEventListener('click', () => {
    const id = viewing?.id;
    closeViewer();
    if (id) openEditor({ id });
  });
  $('btn-doc-delete').addEventListener('click', async () => {
    if (!viewing || !confirm(t('docs.confirmDelete'))) return;
    const id = viewing.id;
    closeViewer();
    await deleteDocument(id);
    toast(t('docs.deleted'));
  });

  onDocumentsChange(render);
  onLanguageChange(() => {
    fillTypes();
    render();
  });
  render();
  return { render };
}

function isoToday() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
