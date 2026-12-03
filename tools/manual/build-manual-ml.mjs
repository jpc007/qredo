// =====================================================================
// QREDO - Mode d'emploi MULTILINGUE (Word, puis PDF par Word)
// ---------------------------------------------------------------------
// Usage :  node build-manual-ml.mjs [fr en nl]      (par défaut : les 3)
//          puis, pour chaque langue :
//          powershell -ExecutionPolicy Bypass -File export-pdf.ps1 -Docx QREDO-Mode-emploi-FR.docx
// Contenu : content/<langue>.mjs (même structure dans toutes les langues).
// Captures : documentation/images/<langue>/ (capture-emulator.mjs, émulateur
//            Android) et documentation/images/common/.
// Résultat : documentation/QREDO-Mode-emploi-<LANGUE>.docx
// =====================================================================

import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  ImageRun,
  LevelFormat,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableOfContents,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from 'docx';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const IMG = resolve(ROOT, 'documentation/images');
const APP_URL = 'https://jpc007.github.io/qredo/';
const VERSION = (readFileSync(resolve(ROOT, 'app/js/app.js'), 'utf8').match(/APP_VERSION = '([^']+)'/) || [])[1] || '';

const CONTENT_W = 9638; // largeur utile A4 (marges 2 cm), en DXA
const RED = 'C62828';
const INK = '1D2433';
const MUTED = '5F6B7A';
const NO_BORDER = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const NO_BORDERS = { top: NO_BORDER, bottom: NO_BORDER, left: NO_BORDER, right: NO_BORDER };

// ----------------------------- Constructeurs -----------------------------
/** Texte avec **gras** simple. */
function runs(text, opts = {}) {
  return String(text)
    .split(/(\*\*[^*]+\*\*)/)
    .filter(Boolean)
    .map((part) => (part.startsWith('**') ? new TextRun({ text: part.slice(2, -2), bold: true, ...opts }) : new TextRun({ text: part, ...opts })));
}
const P = (text) => new Paragraph({ children: runs(text), spacing: { after: 120 } });
const H1 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(text)] });
const H2 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(text)] });

let listInstance = 0;
function steps(items) {
  listInstance++;
  return items.map(
    (t) => new Paragraph({ children: runs(t), numbering: { reference: 'steps', level: 0, instance: listInstance }, spacing: { after: 80 } }),
  );
}
const bullets = (items) =>
  items.map((t) => new Paragraph({ children: runs(t), numbering: { reference: 'bullets', level: 0 }, spacing: { after: 80 } }));

function pngSize(buf) {
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}
function image(path, widthPx) {
  const data = readFileSync(path);
  const { w, h } = pngSize(data);
  return new ImageRun({ type: 'png', data, transformation: { width: widthPx, height: Math.round((widthPx * h) / w) } });
}

const SPACERS = new WeakSet();
function spacer() {
  const p = new Paragraph({ spacing: { after: 120 }, children: [] });
  SPACERS.add(p);
  return p;
}
const trimEnd = (chapter) => (SPACERS.has(chapter.at(-1)) ? chapter.slice(0, -1) : chapter);

function figures(list, widthPx, imgPath) {
  const colW = Math.floor(CONTENT_W / list.length);
  const widths = list.map(() => colW);
  widths[widths.length - 1] = CONTENT_W - colW * (list.length - 1);
  return [
    new Table({
      width: { size: CONTENT_W, type: WidthType.DXA },
      columnWidths: widths,
      borders: { ...NO_BORDERS, insideHorizontal: NO_BORDER, insideVertical: NO_BORDER },
      rows: [
        new TableRow({
          cantSplit: true,
          children: list.map(
            ([file, caption], i) =>
              new TableCell({
                width: { size: widths[i], type: WidthType.DXA },
                borders: NO_BORDERS,
                verticalAlign: VerticalAlign.TOP,
                children: [
                  new Paragraph({ alignment: AlignmentType.CENTER, children: [image(imgPath(file), widthPx)] }),
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { before: 60, after: 160 },
                    children: [new TextRun({ text: caption, italics: true, size: 18, color: MUTED })],
                  }),
                ],
              }),
          ),
        }),
      ],
    }),
    spacer(),
  ];
}

function callout(L, kind, text, title) {
  const c = {
    important: { fill: 'FDECEA', border: RED, label: L.important },
    conseil: { fill: 'E8F5E9', border: '2E7D32', label: L.conseil },
    note: { fill: 'E3F2FD', border: '1565C0', label: L.note },
  }[kind];
  const paras = (Array.isArray(text) ? text : [text]).map((t) => new Paragraph({ children: runs(t), spacing: { after: 60 } }));
  return [
    new Table({
      width: { size: CONTENT_W, type: WidthType.DXA },
      columnWidths: [CONTENT_W],
      rows: [
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: CONTENT_W, type: WidthType.DXA },
              shading: { fill: c.fill, type: ShadingType.CLEAR, color: 'auto' },
              margins: { top: 120, bottom: 80, left: 200, right: 200 },
              borders: { top: NO_BORDER, bottom: NO_BORDER, right: NO_BORDER, left: { style: BorderStyle.SINGLE, size: 24, color: c.border } },
              children: [new Paragraph({ spacing: { after: 60 }, children: [new TextRun({ text: title || c.label, bold: true, color: c.border })] }), ...paras],
            }),
          ],
        }),
      ],
    }),
    spacer(),
  ];
}

function table(headers, rows, widths) {
  const cell = (text, i, header) =>
    new TableCell({
      width: { size: widths[i], type: WidthType.DXA },
      shading: header ? { fill: RED, type: ShadingType.CLEAR, color: 'auto' } : undefined,
      margins: { top: 80, bottom: 80, left: 120, right: 120 },
      children: [new Paragraph({ children: header ? [new TextRun({ text, bold: true, color: 'FFFFFF' })] : runs(text) })],
    });
  const border = { style: BorderStyle.SINGLE, size: 4, color: 'DDE2EA' };
  return [
    new Table({
      width: { size: CONTENT_W, type: WidthType.DXA },
      columnWidths: widths,
      borders: { top: border, bottom: border, left: border, right: border, insideHorizontal: border, insideVertical: border },
      rows: [
        new TableRow({ tableHeader: true, children: headers.map((h, i) => cell(h, i, true)) }),
        ...rows.map((r) => new TableRow({ cantSplit: true, children: r.map((t, i) => cell(t, i, false)) })),
      ],
    }),
    spacer(),
  ];
}

// ----------------------------- Un document -----------------------------
function render(lang, content) {
  const L = content.labels;
  const imgPath = (id) => resolve(IMG, id.startsWith('common/') ? id : `${lang}/${id}`) + '.png';
  const block = ([type, ...a]) => {
    switch (type) {
      case 'h1':
        return [H1(a[0])];
      case 'h2':
        return [H2(a[0])];
      case 'p':
        return [P(a[0])];
      case 'steps':
        return steps(a[0]);
      case 'bullets':
        return bullets(a[0]);
      case 'callout':
        return callout(L, a[0], a[1], a[2]);
      case 'fig':
        return figures(a[0], a[0].length > 1 ? 165 : 180, imgPath); // captures de téléphone : hautes, on limite la largeur
      case 'table':
        return table(a[0], a[1], a[2]);
      default:
        throw new Error(`Bloc inconnu : ${type}`);
    }
  };

  const cover = [
    new Paragraph({ spacing: { before: 1300 }, alignment: AlignmentType.CENTER, children: [image(resolve(ROOT, 'app/icons/icon-512.png'), 130)] }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 400, after: 120 },
      children: [new TextRun({ text: 'QREDO', bold: true, size: 72, color: RED, characterSpacing: 60 })],
    }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 600 }, children: [new TextRun({ text: L.tagline, size: 32, color: INK })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120 }, children: [new TextRun({ text: L.manual, bold: true, size: 44, color: INK })] }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 1100 },
      children: [new TextRun({ text: L.version.replace('{version}', VERSION).replace('{date}', L.date), size: 24, color: MUTED })],
    }),
    new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: L.appAddress, size: 22, color: MUTED })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 400 }, children: [new TextRun({ text: APP_URL, bold: true, size: 28, color: '1565C0' })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: L.badges, size: 22, color: '2E7D32' })] }),
    new Paragraph({ children: [new PageBreak()] }),
    new Paragraph({ spacing: { after: 240 }, children: [new TextRun({ text: L.toc, bold: true, size: 36, color: RED })] }),
    new TableOfContents(L.toc, { hyperlink: true, headingStyleRange: '1-2' }),
  ];
  const closing = new Paragraph({
    spacing: { before: 600 },
    alignment: AlignmentType.CENTER,
    border: { top: { style: BorderStyle.SINGLE, size: 6, color: 'DDE2EA', space: 12 } },
    children: [new TextRun({ text: L.closing, size: 18, color: MUTED })],
  });
  const chapters = content.chapters.map((ch) => trimEnd(ch.flatMap(block)));

  return new Document({
    creator: 'QREDO',
    title: L.docTitle,
    description: L.docTitle,
    styles: {
      default: {
        document: { run: { font: 'Arial', size: 24, color: INK }, paragraph: { spacing: { line: 300 } } },
        heading1: {
          run: { font: 'Arial', size: 36, bold: true, color: RED },
          paragraph: { spacing: { before: 0, after: 200 }, keepNext: true, pageBreakBefore: true },
        },
        heading2: { run: { font: 'Arial', size: 28, bold: true, color: INK }, paragraph: { spacing: { before: 280, after: 120 }, keepNext: true } },
      },
    },
    numbering: {
      config: [
        {
          reference: 'steps',
          levels: [
            {
              level: 0,
              format: LevelFormat.DECIMAL,
              text: '%1.',
              alignment: AlignmentType.START,
              style: { paragraph: { indent: { left: 567, hanging: 397 } }, run: { bold: true, color: RED } },
            },
          ],
        },
        {
          reference: 'bullets',
          levels: [
            {
              level: 0,
              format: LevelFormat.BULLET,
              text: '•',
              alignment: AlignmentType.START,
              style: { paragraph: { indent: { left: 567, hanging: 340 } }, run: { color: RED } },
            },
          ],
        },
      ],
    },
    sections: [
      {
        properties: { page: { margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: L.footer, size: 18, color: MUTED }),
                  new TextRun({ children: [PageNumber.CURRENT], size: 18, color: MUTED }),
                ],
              }),
            ],
          }),
        },
        children: [...cover, ...chapters.flat(), closing],
      },
    ],
  });
}

const langs = process.argv.slice(2).length ? process.argv.slice(2) : ['fr', 'en', 'nl'];
for (const lang of langs) {
  const content = (await import(pathToFileURL(resolve(HERE, 'content', `${lang}.mjs`)).href)).default;
  const out = resolve(ROOT, `documentation/QREDO-Mode-emploi-${lang.toUpperCase()}.docx`);
  writeFileSync(out, await Packer.toBuffer(render(lang, content)));
  console.log('OK ', out);
}
