// =====================================================================
// QREDO - Écriture d'un fichier PDF (sans bibliothèque)
// ---------------------------------------------------------------------
// Chaque page est une image JPEG dessinée par l'appli (ui/send-dossier.js),
// placée sur une page A4. Avantages : toutes les écritures s'affichent
// comme à l'écran (arabe de droite à gauche, chinois…), aucune police à
// intégrer, code minuscule, fonctionne hors ligne sur tous les téléphones.
// =====================================================================

const A4 = { w: 595.28, h: 841.89 }; // points PDF (1/72 pouce)

/**
 * @param {Array<{jpeg: Uint8Array, w: number, h: number}>} pages images JPEG (pixels)
 * @param {{title?: string}} meta
 * @returns {Blob} application/pdf
 */
export function makePdf(pages, meta = {}) {
  const enc = new TextEncoder();
  const parts = []; // Uint8Array successifs
  const offsets = []; // position de chaque objet
  let size = 0;
  const push = (data) => {
    const bytes = typeof data === 'string' ? enc.encode(data) : data;
    parts.push(bytes);
    size += bytes.length;
  };
  const obj = (n, body) => {
    offsets[n] = size;
    push(`${n} 0 obj\n`);
    for (const b of [].concat(body)) push(b);
    push('\nendobj\n');
  };
  // Texte PDF : seulement ASCII imprimable (le titre est une métadonnée, pas affichée)
  const pdfString = (s) => `(${String(s).replace(/[^\x20-\x7E]/g, '').replace(/([\\()])/g, '\\$1')})`;

  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  // Numérotation : 1 catalogue, 2 pages, 3 infos, puis 3 objets par page (page, contenu, image)
  const first = 4;
  const kids = pages.map((_, i) => `${first + i * 3} 0 R`).join(' ');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`);
  obj(3, `<< /Title ${pdfString(meta.title || 'QREDO')} /Producer (QREDO) /Creator (QREDO) >>`);
  pages.forEach((p, i) => {
    const pageN = first + i * 3;
    const contentN = pageN + 1;
    const imgN = pageN + 2;
    // Image ajustée à la page A4 en gardant ses proportions
    const k = Math.min(A4.w / p.w, A4.h / p.h);
    const w = p.w * k;
    const h = p.h * k;
    const x = (A4.w - w) / 2;
    const y = (A4.h - h) / 2;
    const stream = `q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)} cm /Im0 Do Q`;
    obj(pageN, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.w} ${A4.h}] /Resources << /XObject << /Im0 ${imgN} 0 R >> >> /Contents ${contentN} 0 R >>`);
    obj(contentN, [`<< /Length ${stream.length} >>\nstream\n`, stream, '\nendstream']);
    obj(imgN, [
      `<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`,
      p.jpeg,
      '\nendstream',
    ]);
  });
  const count = first + pages.length * 3;
  const xref = size;
  let table = `xref\n0 ${count}\n0000000000 65535 f \n`;
  for (let n = 1; n < count; n++) table += `${String(offsets[n]).padStart(10, '0')} 00000 n \n`;
  push(table);
  push(`trailer\n<< /Size ${count} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}
