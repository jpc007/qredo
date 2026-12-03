// =====================================================================
// QREDO - « Envoyer mon dossier médical » (PDF complet par e-mail)
// ---------------------------------------------------------------------
// Visible seulement quand le dossier est DÉVERROUILLÉ (cadenas ouvert).
// 1. Le patient tape l'adresse e-mail du destinataire.
// 2. QREDO dessine le PDF dans le téléphone (rien n'est envoyé ailleurs) :
//    - page 1 (et suite) en ANGLAIS : synthèse médicale + vignettes des photos ;
//    - puis tout le dossier tel qu'il est dans l'appli, dans sa langue
//      (arabe de droite à gauche, chinois… : dessin du navigateur) ;
//    - puis chaque photo en grand (type, date, note).
// 3. « Ouvrir la messagerie » : menu Partager d'Android (Gmail…) avec le
//    PDF joint ; l'adresse est copiée (une appli web ne peut pas remplir
//    le destinataire d'un message avec pièce jointe : on la colle).
//    Sinon (ordinateur…) : PDF enregistré + messagerie ouverte avec
//    l'adresse déjà remplie.
// =====================================================================

import { buildQrText, toAscii } from '../core/qr-text.js';
import { getDocumentImages, listDocuments, decodeImage } from '../core/documents.js';
import { downloadBlob } from '../core/storage.js';
import { makePdf } from '../core/pdf-writer.js';
import { getLocale, isRtl, t, tl } from '../i18n/i18n.js';

const $ = (id) => document.getElementById(id);
const W = 1240; // A4 à 150 points par pouce
const H = 1754;
const M = 90; // marges
const FONT = '"QREDO Roboto", Roboto, "Noto Sans CJK SC", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const RED = '#c62828';
const INK = '#1d2433';
const MUTED = '#5f6b7a';

// Libellés anglais des lignes du QR (synthèse)
const EN_LABELS = {
  NAME: 'Name',
  SEX: 'Sex',
  DOB: 'Date of birth',
  ADDRESS: 'Address',
  ALLERGY: 'Allergies',
  IMPLANT: 'Implants / devices',
  DIRECTIVE: 'Advance directives',
  CONDITION: 'Medical conditions',
  'RARE DISEASE': 'Rare disease',
  PREGNANCY: 'Pregnancy',
  DISABILITY: 'Disability',
  SURGERY: 'Surgery',
  HOSPITALIZATION: 'Last hospitalisation',
  MEDS: 'Medicines (active substance)',
  VACCINE: 'Vaccines',
  BLOOD: 'Blood group',
  WEIGHT: 'Weight',
  HEIGHT: 'Height',
  CONTACT: 'Emergency contact',
  'TRUSTED PERSON': 'Trusted person',
  GP: 'General practitioner',
  SPECIALIST: 'Specialist',
  INSURANCE: 'Insurance',
  LANG: 'Languages spoken',
  NOTE: 'Note',
  UPDATED: 'Record last updated (UTC)',
};
const VITAL = new Set(['ALLERGY', 'RARE DISEASE', 'PREGNANCY', 'DIRECTIVE', 'IMPLANT']);

// ------------------------------ Dessin des pages ------------------------------
class PdfPages {
  constructor({ rtl, footer }) {
    this.rtl = rtl;
    this.footer = footer;
    this.pages = [];
    this.canvas = null;
  }
  async newPage() {
    await this.finishPage();
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    this.canvas = c;
    this.ctx = c.getContext('2d');
    this.ctx.fillStyle = '#fff';
    this.ctx.fillRect(0, 0, W, H);
    this.ctx.direction = this.rtl ? 'rtl' : 'ltr';
    this.y = M;
  }
  async finishPage() {
    if (!this.canvas) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.fillStyle = MUTED;
    ctx.font = `400 20px ${FONT}`;
    ctx.fillText(`${this.footer} · ${this.pages.length + 1}`, W / 2, H - 45);
    ctx.restore();
    const blob = await new Promise((r) => this.canvas.toBlob(r, 'image/jpeg', 0.85));
    this.pages.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), w: W, h: H });
    this.canvas.width = this.canvas.height = 0; // libère la mémoire (petits téléphones)
    this.canvas = null;
  }
  /** Place disponible ? sinon nouvelle page. */
  async ensure(h) {
    if (!this.canvas || this.y + h > H - M - 30) await this.newPage();
  }
  /** Découpe un texte en lignes (mots ; caractères pour le chinois). */
  wrap(text, maxW) {
    const ctx = this.ctx;
    const lines = [];
    for (const para of String(text).split('\n')) {
      let line = '';
      const tokens = /\s/.test(para) ? para.split(/(\s+)/) : [...para];
      for (const tok of tokens) {
        const test = line + tok;
        if (ctx.measureText(test).width <= maxW || !line) {
          if (ctx.measureText(tok).width > maxW && tok.length > 1) {
            for (const ch of tok) {
              if (ctx.measureText(line + ch).width > maxW && line) {
                lines.push(line);
                line = '';
              }
              line += ch;
            }
          } else line = test;
        } else {
          lines.push(line.trimEnd());
          line = tok.trimStart();
        }
      }
      lines.push(line.trimEnd());
    }
    return lines;
  }
  /** Écrit un texte (retour à la ligne automatique). */
  async text(str, { size = 26, weight = 400, color = INK, indent = 0, gap = 8, rtl = this.rtl } = {}) {
    if (!this.canvas) await this.newPage();
    this.ctx.font = `${weight} ${size}px ${FONT}`;
    const lh = Math.round(size * 1.38);
    const lines = this.wrap(str, W - 2 * M - indent);
    for (const line of lines) {
      await this.ensure(lh);
      const ctx = this.ctx;
      ctx.font = `${weight} ${size}px ${FONT}`;
      ctx.fillStyle = color;
      ctx.direction = rtl ? 'rtl' : 'ltr';
      ctx.textAlign = rtl ? 'right' : 'left';
      ctx.fillText(line, rtl ? W - M - indent : M + indent, this.y + size);
      this.y += lh;
    }
    this.y += gap;
  }
  /** Bandeau de titre rouge. */
  async banner(title, sub) {
    await this.ensure(150);
    const ctx = this.ctx;
    ctx.fillStyle = RED;
    ctx.fillRect(M, this.y, W - 2 * M, 120);
    ctx.fillStyle = '#fff';
    ctx.direction = this.rtl ? 'rtl' : 'ltr';
    ctx.textAlign = this.rtl ? 'right' : 'left';
    const x = this.rtl ? W - M - 30 : M + 30;
    ctx.font = `800 40px ${FONT}`;
    ctx.fillText(title, x, this.y + 55);
    ctx.font = `400 24px ${FONT}`;
    ctx.fillText(sub, x, this.y + 95);
    this.y += 150;
  }
  /** Titre de rubrique avec filet. */
  async heading(str) {
    await this.ensure(90);
    this.y += 14;
    await this.text(str, { size: 32, weight: 800, color: RED, gap: 4 });
    const ctx = this.ctx;
    ctx.fillStyle = '#dde2ea';
    ctx.fillRect(M, this.y, W - 2 * M, 2);
    this.y += 14;
  }
  /** Image ajustée dans un cadre (largeur, hauteur max), alignée selon le sens d'écriture. */
  async image(bitmap, maxW, maxH, { x = null, caption = '' } = {}) {
    const iw = bitmap.width || bitmap.naturalWidth;
    const ih = bitmap.height || bitmap.naturalHeight;
    const k = Math.min(maxW / iw, maxH / ih, 1.5);
    const w = Math.round(iw * k);
    const h = Math.round(ih * k);
    await this.ensure(h + (caption ? 40 : 10));
    const px = x ?? (W - w) / 2;
    this.ctx.drawImage(bitmap, px, this.y, w, h);
    this.ctx.strokeStyle = '#dde2ea';
    this.ctx.strokeRect(px, this.y, w, h);
    return { w, h, x: px };
  }
}

// ------------------------------ Contenu ------------------------------
const pad = (n) => String(n).padStart(2, '0');
function nowUtc() {
  const d = new Date();
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`;
}

/** Page(s) 1 : synthèse médicale en anglais, à partir du texte du QR + vignettes des photos. */
async function englishSummary(pdf, state, docs, images) {
  pdf.rtl = false;
  await pdf.newPage();
  await pdf.banner('EMERGENCY MEDICAL SUMMARY', `QREDO · patient medical record · generated ${nowUtc()}`);
  const lines = buildQrText(state).split('\n').slice(1);
  for (const raw of lines) {
    const m = raw.match(/^([A-Z][A-Z ]*):\s?(.*)$/);
    if (!m) continue;
    const [, key, value] = m;
    const label = EN_LABELS[key] || key;
    const vital = VITAL.has(key);
    await pdf.text(label, { size: 22, weight: 700, color: vital ? RED : MUTED, gap: 0 });
    let v = value;
    if (key === 'RARE DISEASE' && /ORPHA:\d+/.test(v)) v += ' – details: www.orpha.net';
    const items = ['ALLERGY', 'MEDS', 'CONDITION', 'SURGERY', 'VACCINE', 'IMPLANT', 'DIRECTIVE', 'DISABILITY', 'INSURANCE'].includes(key) ? v.split('; ') : [v];
    for (const it of items) await pdf.text(items.length > 1 ? `• ${it}` : it, { size: 26, weight: vital ? 700 : 400, color: INK, indent: 20, gap: 2 });
    pdf.y += 6;
  }
  if (docs.length) {
    await pdf.heading(`Medical documents (${docs.length}) – full size at the end of this file`);
    const cols = 3;
    const cw = Math.floor((W - 2 * M - (cols - 1) * 24) / cols);
    for (let i = 0; i < docs.length; i += cols) {
      await pdf.ensure(330);
      const rowY = pdf.y;
      let maxH = 0;
      for (let j = 0; j < cols && i + j < docs.length; j++) {
        const d = docs[i + j];
        const bmp = images.get(d.id);
        if (!bmp) continue;
        pdf.y = rowY;
        const r = await pdf.image(bmp, cw, 250, { x: M + j * (cw + 24) });
        const ctx = pdf.ctx;
        ctx.direction = 'ltr';
        ctx.textAlign = 'left';
        ctx.fillStyle = MUTED;
        ctx.font = `400 20px ${FONT}`;
        ctx.fillText(`${tl('en', `doctype.${d.type}`)} · ${d.date || ''}`.slice(0, 40), r.x, rowY + r.h + 26);
        maxH = Math.max(maxH, r.h + 40);
      }
      pdf.y = rowY + maxH + 16;
    }
  }
  await pdf.text('The complete record, in the patient’s language, follows on the next pages.', { size: 22, color: MUTED, gap: 0 });
}

/** Lit une rubrique du formulaire telle qu'elle est affichée (libellés et valeurs dans la langue de l'appli). */
function readCard(card) {
  const items = [];
  const valueOf = (el) => {
    if (el.tagName === 'SELECT') return el.value ? el.options[el.selectedIndex]?.textContent.trim() : '';
    if (el.type === 'checkbox') return el.checked ? '✓' : '';
    return el.value.trim();
  };
  const checked = [...card.querySelectorAll('.check')].filter((c) => c.querySelector('input:checked'));
  if (checked.length) items.push({ value: checked.map((c) => (c.querySelector('[data-i18n]') || c).textContent.trim()).join(' · ') });
  for (const el of card.querySelectorAll('.card__body label:not(.check), .card__body .field, .card__body .row')) {
    if (el.closest('.check')) continue;
    if (el.matches('.row')) {
      const v = [...el.querySelectorAll('input:not([type=hidden]):not([type=checkbox]), select')].map(valueOf).filter(Boolean).join(' · ');
      if (v) items.push({ value: v });
      continue;
    }
    if (el.closest('.row')) continue;
    const caption = (el.querySelector(':scope > span, :scope > [data-i18n]') || {}).textContent?.trim() || '';
    if (el.matches('.field')) {
      const d = el.querySelector('.dspin-locked__text');
      if (d && d.textContent.trim()) items.push({ caption, value: d.textContent.trim() });
      continue;
    }
    const ctrl = el.querySelector('input:not([type=hidden]), select, textarea');
    if (!ctrl) continue;
    if (ctrl.type === 'checkbox') {
      if (ctrl.checked) items.push({ value: `✓ ${caption || el.textContent.trim()}` });
      continue;
    }
    const v = valueOf(ctrl);
    if (v) items.push({ caption, value: v });
  }
  const status = card.querySelector('.rare-status__ok');
  if (status) items.push({ value: status.textContent.trim() });
  return items;
}

/** Dossier complet dans la langue de l'appli, rubrique par rubrique. */
async function fullRecord(pdf, state, name) {
  pdf.rtl = isRtl();
  await pdf.newPage();
  await pdf.banner(`${t('send.pdfTitle')} – ${name}`, t('send.generated', { date: nowUtc() }));
  for (const card of document.querySelectorAll('#dossier-form > .card')) {
    if (card.id === 'docs-card') continue;
    const items = readCard(card);
    if (!items.length) continue;
    await pdf.heading(card.querySelector('h2').textContent.trim());
    for (const it of items) {
      if (it.caption) await pdf.text(it.caption, { size: 22, weight: 700, color: MUTED, gap: 0 });
      // Arabe : un numéro de téléphone, une date, un nom en lettres latines restent écrits de gauche à droite
      const value = pdf.rtl && !/[\u0590-\u08FF]/.test(it.value) ? `\u2066${it.value}\u2069` : it.value;
      await pdf.text(value, { size: 26, indent: it.caption ? 16 : 0, gap: 6 });
    }
  }
}

/** Chaque photo en grand, une par page. */
async function photoPages(pdf, docs, images) {
  const fmt = new Intl.DateTimeFormat(getLocale(), { dateStyle: 'long' });
  for (const d of docs) {
    const bmp = images.get(d.id);
    if (!bmp) continue;
    await pdf.newPage();
    const title = [t(`doctype.${d.type}`), d.date ? fmt.format(new Date(`${d.date}T12:00:00`)) : '', d.note].filter(Boolean).join(' · ');
    await pdf.heading(title);
    await pdf.image(bmp, W - 2 * M, H - pdf.y - M - 60);
  }
}

/** Construit le PDF complet. */
export async function buildDossierPdf(state, onProgress = () => {}) {
  const name = [String(state.firstName || '').trim(), String(state.lastName || '').trim().toUpperCase()].filter(Boolean).join(' ') || '—';
  await document.fonts?.load(`26px ${FONT}`, 'Aa é ا 中');
  const docs = listDocuments();
  const images = new Map();
  for (const d of docs) {
    const x = await getDocumentImages(d.id);
    if (x?.image) images.set(d.id, await decodeImage(x.image));
  }
  const pdf = new PdfPages({ rtl: false, footer: `QREDO · ${toAscii(name)}` });
  const step = async (fn) => {
    await fn();
    onProgress(pdf.pages.length + 1);
  };
  await step(() => englishSummary(pdf, state, docs, images));
  await step(() => fullRecord(pdf, state, name));
  await step(() => photoPages(pdf, docs, images));
  await pdf.finishPage();
  for (const b of images.values()) b.close?.();
  const slug = toAscii(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'patient';
  const d = new Date();
  const file = `QREDO-dossier-medical-${slug}-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.pdf`;
  return { blob: makePdf(pdf.pages, { title: `QREDO medical record - ${toAscii(name)}` }), file, name, pages: pdf.pages.length };
}

// ------------------------------ Interface ------------------------------
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * @param {{getState: Function, toast: Function, flush: Function}} hooks
 */
export function setupSendDossier({ getState, toast, flush }) {
  const input = $('send-email');
  const dlg = $('dlg-send');
  let ready = null; // { blob, file, name }
  input.value = localStorage.getItem('qredo.sendTo') || '';

  async function prepare() {
    flush();
    const email = input.value.trim();
    if (!EMAIL_RE.test(email)) {
      toast(t('send.invalidEmail'));
      input.focus();
      return null;
    }
    localStorage.setItem('qredo.sendTo', email);
    toast(t('send.building'));
    $('btn-send').disabled = true;
    try {
      return { ...(await buildDossierPdf(getState())), email };
    } catch {
      toast(t('docs.error'));
      return null;
    } finally {
      $('btn-send').disabled = false;
    }
  }

  // 1. Préparer le PDF, puis proposer d'ouvrir la messagerie (un nouvel appui est exigé par Android)
  $('btn-send').addEventListener('click', async () => {
    ready = await prepare();
    if (!ready) return;
    $('send-ready-text').textContent = t('send.readyText', { email: ready.email, pages: ready.pages });
    $('toast').hidden = true; // « Préparation du PDF… » n'a plus lieu d'être
    dlg.showModal();
  });

  // 2. Ouvrir la messagerie : PDF joint (menu Partager), adresse copiée
  $('btn-send-open').addEventListener('click', async () => {
    if (!ready) return;
    const { blob, file, name, email } = ready;
    dlg.close();
    try {
      await navigator.clipboard?.writeText(email);
    } catch {
      /* presse-papiers indisponible : l'adresse reste affichée dans QREDO */
    }
    const pdfFile = new File([blob], file, { type: 'application/pdf' });
    const subject = t('send.subject', { name });
    const body = t('send.body', { name });
    if (navigator.canShare?.({ files: [pdfFile] })) {
      try {
        await navigator.share({ files: [pdfFile], title: subject, text: body });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return; // l'utilisateur a fermé le menu
      }
    }
    // Ordinateur ou partage indisponible : PDF enregistré + messagerie avec l'adresse remplie
    downloadBlob(blob, file);
    toast(t('send.fallback'));
    setTimeout(() => {
      location.href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    }, 800);
  });
  $('btn-send-cancel').addEventListener('click', () => dlg.close());

  // Enregistrer seulement le PDF
  $('btn-send-pdf').addEventListener('click', async () => {
    flush();
    toast(t('send.building'));
    try {
      const r = await buildDossierPdf(getState());
      downloadBlob(r.blob, r.file);
      toast(t('send.saved'));
    } catch {
      toast(t('docs.error'));
    }
  });
}
