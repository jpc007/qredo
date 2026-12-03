// Construit QREDO-presentation.pptx à partir de timing.json (scènes + durées) et des vraies captures
const pptxgen = require('pptxgenjs');
const fs = require('fs');
const { applyTheme } = require(process.env.SKILL + '/scripts/apply_theme.js');
const sc = JSON.parse(fs.readFileSync('timing.json', 'utf8'));
const IMG = '/mnt/user-data/uploads/documentation/images/';
const { imageSize } = require('./imgsize.js');

const THEME = { name: 'QREDO', headFontFace: 'Arial', bodyFontFace: 'Calibri',
  colors: { dk1: '0E1520', lt1: 'FFFFFF', dk2: '18233A', lt2: 'F4F6FA', accent1: 'D32F2F', accent2: 'FF7A7A', accent3: '9AA8BC',
    accent4: '3BD67A', accent5: '2A3850', accent6: 'A61E1E', hlink: 'FF7A7A', folHlink: 'D32F2F' } };

const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE';              // 13.33 × 7.5 in
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = 'QREDO – Présentation';
pres.author = 'Smart Choice';
const C = pres.SchemeColor;
const W = 13.333, H = 7.5;

pres.defineSlideMaster({ title: 'QREDO_FOND', background: { path: 'bg.png' },
  objects: [
    { rect: { x: 0.6, y: 0.5, w: 0.42, h: 0.42, fill: { color: C.accent1 }, rectRadius: 0.08 } },
    { text: { text: '+', options: { x: 0.6, y: 0.46, w: 0.42, h: 0.46, align: 'center', valign: 'middle', fontSize: 26, bold: true, color: C.background1, margin: 0 } } },
    { text: { text: 'QREDO', options: { x: 1.12, y: 0.5, w: 2.5, h: 0.42, fontSize: 20, bold: true, charSpacing: 4, color: C.background1, margin: 0, valign: 'middle' } } },
  ],
  slideNumber: { x: 12.0, y: 0.52, w: 0.8, h: 0.38, fontSize: 12, color: '9AA8BC', align: 'right' } });

const PHONE_H = 5.9;
function phone(slide, file, x, y, h, name) {
  const [iw, ih] = imageSize(IMG + file);
  const card = file.includes('21-carte');
  const w = h * iw / ih, pad = card ? 0 : 0.09;
  if (!card) slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x - pad, y: y - pad, w: w + 2 * pad, h: h + 2 * pad, rectRadius: 0.32,
    fill: { color: '05070B' }, line: { color: '2B3445', width: 1.5 }, objectName: '!!cadre_' + name,
    shadow: { type: 'outer', color: '000000', opacity: 0.55, blur: 24, offset: 10, angle: 90 } });
  slide.addImage({ path: IMG + file, x, y, w, h, objectName: '!!img_' + name, altText: 'Capture QREDO : ' + file,
    shadow: card ? { type: 'outer', color: '000000', opacity: 0.5, blur: 18, offset: 8, angle: 90 } : undefined });
  return w;
}

sc.forEach((s, i) => {
  const slide = pres.addSlide({ masterName: 'QREDO_FOND' });
  slide.addNotes(s.text);
  const isEnd = s.layout === 'end', isLock = s.layout === 'lock', isScan = s.layout === 'scan';
  // téléphones
  const imgs = s.imgs;
  if (isLock) {
    const h = 6.2, w = h * 1082 / 2426; phone(slide, imgs[0], W - 1.0 - w, 0.7, h, imgs[0]);
  } else if (isScan) {
    const h = 5.8; phone(slide, imgs[0], 1.2, 1.2, h, imgs[0]);
  } else if (!isEnd) {
    let x = W - 0.8;
    const hs = imgs.length > 1 ? [PHONE_H, PHONE_H * 0.86] : [PHONE_H + 0.3];
    for (let k = imgs.length - 1; k >= 0; k--) {
      const f = imgs[k]; const [iw, ih] = imageSize(IMG + f); const card = f.includes('21-carte');
      const h = card ? 2.4 : hs[k]; const w = h * iw / ih; x -= w;
      const y = card ? 4.0 : 0.85 + (PHONE_H + 0.3 - h) / 2;
      phone(slide, f, x, y, h, f);
      x -= 0.45;
    }
  }
  // texte
  const tx = isScan ? 5.2 : 0.75, tw = isScan ? 7.4 : (isLock ? 7.6 : (s.imgs.some(f=>f.includes('21-carte')) ? 4.6 : 6.0));
  const ty = isLock ? 3.6 : (isEnd ? 2.3 : 1.7);
  slide.addText(s.kicker.toUpperCase(), { x: tx, y: ty, w: tw, h: 0.4, fontSize: 14, bold: true, charSpacing: 3, color: s.accent ? C.accent2 : C.accent1, margin: 0, isTextBox: true, objectName: '!!kicker' });
  slide.addText(s.title, { x: tx, y: ty + 0.45, w: tw, h: isEnd ? 1.8 : 1.6, fontFace: THEME.headFontFace, fontSize: isEnd ? 88 : (isLock ? 46 : 40), bold: true, color: C.background1, margin: 0, valign: 'top', fit: 'none', isTextBox: true, objectName: '!!titre' });
  let y = ty + 2.2;
  if (s.points) {
    slide.addText(s.points.map((p, k) => ({ text: p, options: { bullet: { indent: 18 }, breakLine: k < s.points.length - 1 } })),
      { x: tx, y, w: tw, h: 0.55 * s.points.length + 0.2, fontSize: 20, color: C.background2, paraSpaceAfter: 10, margin: 0, valign: 'top', isTextBox: true, objectName: 'points' });
  } else if (!isLock && !isEnd && !isScan) {
    // phrase-clé tirée de la voix off
    const first = s.text.split(/(?<=[.?!])\s/)[0];
    slide.addText(first, { x: tx, y, w: tw - 0.3, h: 1.6, fontSize: 20, color: '9AA8BC', margin: 0, valign: 'top', isTextBox: true, objectName: 'phrase' });
  }
  if (isLock) slide.addText(s.text.split(/(?<=[.?!])\s/).slice(0, 3).join(' '), { x: tx, y: ty + 1.4, w: tw, h: 1.2, fontSize: 18, color: '9AA8BC', margin: 0, isTextBox: true });
  if (isScan) {
    slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: tx, y: 3.9, w: 7.0, h: 3.0, rectRadius: 0.15, fill: { color: '070B11' }, line: { color: '2A3850', width: 1 }, objectName: 'term' });
    slide.addText([{ text: 'CE QUE LIT LE SECOURISTE', options: { fontSize: 11, color: '9AA8BC', breakLine: true, charSpacing: 2 } }]
      .concat(s.lines.map((l, k) => { const p = l.split('  '); return [{ text: p[0] + '  ', options: { color: 'FF7A7A', fontFace: 'Courier New', fontSize: 16, bold: true } }, { text: p.slice(1).join('  '), options: { color: 'F4F6FA', fontFace: 'Courier New', fontSize: 16, breakLine: k < s.lines.length - 1 } }]; }).flat()),
      { x: tx + 0.3, y: 4.05, w: 6.5, h: 2.75, margin: 0, valign: 'top', paraSpaceAfter: 4, isTextBox: true, objectName: 'lignes' });
  }
  if (isEnd) {
    slide.addText('jpc007.github.io/qredo', { x: tx, y: 4.5, w: 8, h: 0.6, fontFace: 'Courier New', fontSize: 28, bold: true, color: C.accent2, margin: 0, isTextBox: true });
    slide.addText('Gratuit · Sans compte · Vos données restent sur votre appareil', { x: tx, y: 5.25, w: 9, h: 0.5, fontSize: 18, color: C.background2, margin: 0, isTextBox: true });
    slide.addText('QR Electronic Data Organiser · Idée originale : Dr L. Bodson', { x: tx, y: 6.4, w: 9, h: 0.4, fontSize: 13, color: '9AA8BC', margin: 0, isTextBox: true });
    const h = 6.0, w = h * 540 / 1200; phone(slide, s.imgs[0], W - 1.0 - w, 0.75, h, s.imgs[0]);
  }
  // voix off (lecture auto ajoutée au post-traitement)
  slide.addMedia({ type: 'audio', path: `out/audio/${s.id}.mp3`, x: 12.55, y: 6.85, w: 0.4, h: 0.4 });
});

(async () => {
  await pres.writeFile({ fileName: 'raw.pptx' });
  await applyTheme('raw.pptx', THEME);
  console.log('ok');
})();
