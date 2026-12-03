// =====================================================================
// QREDO - Captures d'écran du mode d'emploi sur l'ÉMULATEUR ANDROID
// ---------------------------------------------------------------------
// Prérequis :
//   1. émulateur démarré :  emulator -avd Louisia_Demo
//   2. appli servie en local sur le PC (port 5599) :
//        node ../../tools/manual/serve.mjs   (ou VS Code « Go Live » sur 5599)
//   3. adb reverse tcp:5599 tcp:5599  (le téléphone virtuel voit localhost:5599)
//   4. QREDO ouverte dans Chrome de l'émulateur (de préférence le raccourci
//      « écran d'accueil » : plein écran, sans barre d'adresse)
// Usage :  node capture-emulator.mjs [fr en nl]
// Résultat : documentation/images/<langue>/NN-nom.png (captures 1080 × 2400)
//
// Pilotage : protocole de débogage de Chrome (adb forward) pour préparer
// chaque écran (langue, rubrique ouverte, fenêtre affichée…), puis
// « adb exec-out screencap » pour une capture réelle de l'écran Android.
// =====================================================================

import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';

const HERE = dirname(fileURLToPath(import.meta.url));
const IMG = resolve(HERE, '../../documentation/images');
const ADB = resolve(process.env.LOCALAPPDATA, 'Android/Sdk/platform-tools/adb.exe');
const DEVICE = process.env.QREDO_DEVICE || 'emulator-5554';
const PORT = 9225;
// Arguments : langues (fr en nl) et/ou « common » (écrans communs en arabe). Sans argument : tout.
const ARGS = process.argv.slice(2);
const LANGS = ARGS.length ? ARGS.filter((a) => a !== 'common') : ['fr', 'en', 'nl'];
const WITH_COMMON = !ARGS.length || ARGS.includes('common');
const RARE = { fr: 'Syndrome de Marfan', en: 'Marfan syndrome', nl: 'Syndroom van Marfan' };

const adb = (...args) => execFileSync(ADB, ['-s', DEVICE, ...args], { maxBuffer: 64 * 1024 * 1024 });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ------------------------------ Connexion CDP ------------------------------
adb('forward', `tcp:${PORT}`, 'localabstract:chrome_devtools_remote');
let ws;
let seq = 0;
const pending = new Map();
async function connect() {
  const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const target = list.find((t) => t.type === 'page' && t.url.includes('localhost:5599'));
  if (!target) throw new Error('QREDO (localhost:5599) n’est pas ouverte dans Chrome de l’émulateur');
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.once('open', r));
  ws.on('message', (m) => {
    const j = JSON.parse(m);
    if (j.id && pending.has(j.id)) {
      pending.get(j.id)(j);
      pending.delete(j.id);
    }
    // Boîtes de confirmation (« Remplacer le dossier ? ») : acceptées
    if (j.method === 'Page.javascriptDialogOpening') send('Page.handleJavaScriptDialog', { accept: true });
  });
  await send('Page.enable');
}
function send(method, params = {}) {
  const id = ++seq;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((r) => pending.set(id, r));
}
async function js(expression) {
  const r = await send('Runtime.evaluate', { expression: `(async () => { ${expression} })()`, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'erreur JS');
  return r.result?.result?.value;
}
async function navigate(url) {
  await send('Page.navigate', { url });
  await wait(3500);
}
const touch = (type, x, y) => send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
/** Appui réel du doigt au centre d'un élément (geste utilisateur, comme sur le vrai téléphone). */
async function tap(sel) {
  const p = await js(`const b = document.querySelector('${sel}').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 };`);
  await touch('touchStart', p.x, p.y);
  await touch('touchEnd');
}

// ------------------------------ Outils d'écran ------------------------------
let outDir = IMG;
function shot(name) {
  const png = adb('exec-out', 'screencap', '-p');
  writeFileSync(resolve(outDir, `${name}.png`), png);
  console.log(`  ✓ ${name}`);
}
/** Masque le message temporaire, attend que l'écran soit stable. */
async function calm(ms = 500) {
  await js(`document.getElementById('toast').hidden = true;`);
  await wait(ms);
}
/** Ouvre la rubrique (si fermée) et l'amène sous la barre du haut. */
async function openCard(i18nKey, extra = 0) {
  await js(`
    const c = document.querySelector('h2[data-i18n="${i18nKey}"]').closest('.card');
    if (c.classList.contains('is-collapsed')) c.querySelector('.card__head').click();
    c.scrollIntoView({ block: 'start' });
    if (${extra}) scrollBy(0, ${extra});
  `);
  await calm(700);
}
const scrollToSel = (sel, block = 'start') => js(`document.querySelector('${sel}').scrollIntoView({ block: '${block}' });`);

// Photo de synthèse d'un cliché radio posé de travers sur une table (pour la rubrique Documents)
const FAKE_XRAY = `
  const c = document.createElement('canvas'); c.width = 1500; c.height = 2000;
  const g = c.getContext('2d');
  g.fillStyle = '#d6ccbd'; g.fillRect(0, 0, 1500, 2000);
  g.fillStyle = '#16181d'; g.beginPath(); g.moveTo(260,330); g.lineTo(1240,260); g.lineTo(1320,1700); g.lineTo(190,1760); g.closePath(); g.fill();
  g.strokeStyle = '#9aa3ad'; g.lineWidth = 26;
  for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(760, 760 + i * 95, 360 - i * 12, 70, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); }
  g.fillStyle = '#b7bec7'; g.fillRect(735, 520, 50, 1050);
  const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9));
  const dt = new DataTransfer(); dt.items.add(new File([blob], 'radio.jpg', { type: 'image/jpeg' }));
  const input = document.getElementById('doc-file-import'); input.files = dt.files;
  input.dispatchEvent(new Event('change', { bubbles: true }));
`;

// ------------------------------ Une langue ------------------------------
async function captureLanguage(lang) {
  outDir = resolve(IMG, lang);
  mkdirSync(outDir, { recursive: true });
  console.log(`\n=== ${lang.toUpperCase()} ===`);
  // Départ propre : patient de test Dupont, langue choisie
  await js(`localStorage.clear(); sessionStorage.clear(); indexedDB.deleteDatabase('qredo'); localStorage.setItem('qredo.lang', '${lang}');`);
  await navigate('http://localhost:5599/?exemple=1');
  await js(`scrollTo(0, 0);`);
  await calm(1500);
  shot('01-accueil');

  // Menu ⋮ : langues
  await js(`document.getElementById('btn-menu').click();`);
  await wait(500);
  shot('02-menu-langue');
  await js(`document.getElementById('btn-menu').click();`);

  // Liseré : doigt posé et glissé jusqu'à « Médicaments » (bulle visible)
  const pos = await js(`
    const items = [...document.querySelectorAll('.rail__item')];
    const a = items[0].getBoundingClientRect();
    const b = items.find((x) => x.getAttribute('aria-label').length && x.textContent.includes('💊')).getBoundingClientRect();
    return { x: a.x + a.width / 2, y0: a.y + a.height / 2, y1: b.y + b.height / 2 };
  `);
  await touch('touchStart', pos.x, pos.y0);
  for (let k = 1; k <= 8; k++) {
    await touch('touchMove', pos.x, pos.y0 + ((pos.y1 - pos.y0) * k) / 8);
    await wait(40);
  }
  await wait(300);
  shot('03-liseré');
  await touch('touchEnd');
  await wait(400);

  // Identité : date verrouillée, puis flèches
  await openCard('identity.title');
  shot('04-identite');
  await js(`document.querySelector('.dspin-locked__edit').click(); document.querySelector('.dspin').scrollIntoView({ block: 'center' });`);
  await calm();
  shot('05-date-fleches');
  await js(`document.querySelector('.dspin__done').click();`);

  await openCard('allergies.title');
  shot('06-allergies');
  await openCard('conditions.title');
  shot('07-maladies');

  // Maladie rare reconnue par Orphanet + grossesse
  await openCard('rare.title');
  await js(`
    const i = document.querySelector('[data-field="rareDisease"]');
    i.focus(); i.value = ${JSON.stringify(RARE[lang])};
    i.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 1500));
    i.dispatchEvent(new Event('change', { bubbles: true })); i.blur();
    const p = document.querySelector('h2[data-i18n="pregnancy.title"]').closest('.card');
    if (p.classList.contains('is-collapsed')) p.querySelector('.card__head').click();
  `);
  await openCard('rare.title');
  shot('08-maladie-rare');

  await openCard('meds.title');
  shot('09-medicaments');
  await scrollToSel('#med-interactions', 'center');
  await calm();
  shot('10-interactions');

  await openCard('vaccines.title');
  shot('11-vaccins');
  await openCard('wishes.title');
  shot('12-volontes');
  await openCard('contacts.title');
  shot('13-contacts');

  // Documents : photo -> cadrage -> fiche -> vignette
  await openCard('docs.title');
  await js(FAKE_XRAY);
  await wait(2500);
  shot('14-cadrage');
  await js(`document.getElementById('btn-crop-ok').click();`);
  await wait(2500);
  shot('15-fiche-document');
  await js(`document.getElementById('btn-doc-save').click();`);
  await wait(4000); // photo réduite et enregistrée
  await openCard('docs.title');
  await wait(800);
  shot('16-documents');

  // QR code, plein écran, fond d'écran
  await scrollToSel('.card--qr');
  await calm(800);
  shot('17-qr-code');
  await js(`document.getElementById('btn-fullscreen')?.click() ?? document.querySelector('[data-i18n="qr.fullscreen"]')?.click();`);
  await wait(800);
  shot('18-qr-plein-ecran');
  await js(`document.getElementById('overlay-qr').click();`);
  await scrollToSel('h2[data-i18n="wallpaper.title"]');
  await calm();
  shot('19-fond-ecran');

  // Sauvegarde
  await scrollToSel('h2[data-i18n="transfer.title"]');
  await calm();
  shot('20-transferer');
  await js(`scrollTo(0, 0);`);
  await calm();
  await tap('#btn-save');
  await wait(1500);
  shot('21-consigne-sauvegarde');
  await js(`document.getElementById('btn-savehint-cancel').click();`);

  // Cadenas
  await js(`document.getElementById('btn-lock').click(); scrollTo(0, 0);`);
  await calm(800);
  shot('22-cadenas');
  await js(`document.getElementById('btn-lock').click();`);

  // Quitter (bouton Retour)
  await calm(2600);
  await js(`history.back();`);
  await wait(800);
  shot('23-quitter');
  await js(`document.getElementById('btn-exit-stay').click();`);

  // Fiche vide (après « Effacer les données de Chrome » ou nouveau téléphone)
  await js(`localStorage.clear(); localStorage.setItem('qredo.lang', '${lang}'); indexedDB.deleteDatabase('qredo');`);
  await navigate('http://localhost:5599/');
  await js(`scrollTo(0, 0);`);
  await calm(1200);
  shot('24-fiche-vide');

  // Bas de page : bouton « Mettre à jour »
  await js(`document.querySelector('.footer').scrollIntoView({ block: 'end' });`);
  await calm();
  shot('25-mise-a-jour');
}

// Écrans communs : interface en arabe (seconde langue, listes bilingues)
async function captureArabic() {
  outDir = resolve(IMG, 'common');
  mkdirSync(outDir, { recursive: true });
  console.log('\n=== Arabe (écrans communs) ===');
  await js(`localStorage.clear(); localStorage.setItem('qredo.lang', 'ar');`);
  await navigate('http://localhost:5599/?exemple=1');
  await wait(1000);
  shot('ar-seconde-langue');
  await js(`[...document.querySelectorAll('#medlang-choices button')].find((b) => b.lang === 'fr').click();`);
  await openCard('conditions.title');
  shot('ar-listes-bilingues');
}

await connect();
for (const lang of LANGS) await captureLanguage(lang);
if (WITH_COMMON) await captureArabic();
ws.close();
console.log('\nCaptures terminées.');
