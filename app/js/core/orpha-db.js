// =====================================================================
// QREDO - Liste des maladies rares Orphanet (dans l'appli, hors ligne)
// ---------------------------------------------------------------------
// Fichiers générés par tools/orpha/build-orpha-db.py (nomenclature
// officielle Orphanet, CC BY 4.0) : un par langue (FR, EN, DE, NL, IT,
// PT, ES) + les noms anglais pour le QR code. On ne charge que la langue
// des noms médicaux du patient, à la première utilisation. La recherche
// se fait DANS le téléphone : le nom de la maladie n'est envoyé nulle part.
// =====================================================================

const LANGS = ['fr', 'en', 'de', 'nl', 'it', 'pt', 'es'];
const BASE = 'data/orpha/';
let current = null; // { lang, items: [{code, name, keys}] , byCode: Map, count, version }
let enNames = null; // Map code -> nom anglais
let loading = null;

/** Clé de recherche : minuscules, sans accents ni ponctuation. */
export function normalize(s) {
  return String(s ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Charge la liste dans la langue demandée (+ noms anglais). Renvoie null si indisponible. */
export function loadOrpha(lang) {
  const l = LANGS.includes(lang) ? lang : 'en';
  if (current?.lang === l && enNames) return Promise.resolve(current);
  if (loading?.lang === l) return loading.promise;
  const promise = (async () => {
    try {
      const [list, en] = await Promise.all([
        fetch(`${BASE}orpha-${l}.json`).then((r) => (r.ok ? r.json() : Promise.reject(r.status))),
        enNames ? null : fetch(`${BASE}orpha-en-names.json`).then((r) => (r.ok ? r.json() : Promise.reject(r.status))),
      ]);
      if (en) enNames = new Map(en.names);
      const items = list.items.map(([code, name, syns = []]) => ({ code, name, syns, keys: [name, ...syns].map(normalize) }));
      current = { lang: l, items, byCode: new Map(items.map((it) => [it.code, it])), count: items.length, version: list.version };
      return current;
    } catch {
      return null; // hors ligne et jamais chargée : l'appli fonctionne en texte libre
    } finally {
      loading = null;
    }
  })();
  loading = { lang: l, promise };
  return promise;
}

export const orphaInfo = () => (current ? { count: current.count, version: current.version, lang: current.lang } : null);

/**
 * Recherche approchée : début du nom > début d'un mot > contenu, synonymes compris.
 * @returns {Array<{code, name, via}>} via = synonyme trouvé (si ce n'est pas le nom)
 */
export function searchOrpha(query, limit = 8) {
  const q = normalize(query);
  if (!current || q.length < 2) return [];
  const scored = [];
  for (const it of current.items) {
    let best = 0;
    let via = '';
    it.keys.forEach((k, i) => {
      let s = 0;
      if (k === q) s = 4;
      else if (k.startsWith(q)) s = 3;
      else if (k.includes(` ${q}`)) s = 2;
      else if (q.length >= 4 && k.includes(q)) s = 1;
      if (s > best) {
        best = s;
        via = i ? [it.name, ...it.syns][i] : '';
      }
    });
    if (best) scored.push({ code: it.code, name: it.name, via, score: best + (via ? 0 : 0.5) - it.name.length / 1000 });
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}

/** Texte saisi -> code ORPHA si c'est exactement un nom / synonyme, ou s'il contient « ORPHA:558 ». */
export function findOrpha(text) {
  const m = /ORPHA\s*:?\s*(\d+)/i.exec(String(text ?? ''));
  if (m && current?.byCode.has(+m[1])) return +m[1];
  const k = normalize(String(text ?? '').replace(/\(?ORPHA\s*:?\s*\d+\)?/i, ''));
  if (!current || !k) return null;
  const it = current.items.find((x) => x.keys.includes(k));
  return it ? it.code : null;
}

export const localName = (code) => current?.byCode.get(+code)?.name || '';
export const englishName = (code) => enNames?.get(+code) || '';

/** Fiche Orphanet de la maladie (site en ligne : conduite à tenir, guide d'urgence). */
export function orphaUrl(code, lang) {
  return `https://www.orpha.net/${LANGS.includes(lang) ? lang : 'en'}/disease/detail/${code}`;
}
