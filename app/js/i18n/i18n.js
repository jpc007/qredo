// =====================================================================
// QREDO - Traduction de l'interface (9 langues, dont l'arabe et le chinois)
// ---------------------------------------------------------------------
// Toutes les traductions sont écrites DANS l'application (js/i18n/*.js) :
// aucun service en ligne, rien n'est téléchargé, tout marche hors ligne.
// Le CONTENU du QR code, lui, reste toujours en anglais médical
// (voir core/qr-text.js) : seul l'affichage change de langue.
//
// Dans le HTML :
//   data-i18n="cle"             -> texte de l'élément
//   data-i18n-html="cle"        -> texte avec mise en forme (<strong>, <em>)
//   data-i18n-placeholder="cle" -> attribut placeholder
//   (idem : -aria-label, -title, -alt, -content, -value)
//   data-i18n-med="cle"         -> texte dans la LANGUE DES NOMS MÉDICAUX
//                                  (caché si c'est la même que l'interface)
//   data-i18n-med-value="cle"   -> attribut value dans cette langue (suggestions)
//
// DEUX LANGUES :
// - la langue de l'INTERFACE (titres, boutons, messages), au choix ;
// - la langue des NOMS MÉDICAUX : celle dans laquelle le patient connaît
//   ses médicaments et ses maladies (son médecin, sa pharmacie : en
//   Belgique, FR / NL / DE). Elle suit l'interface quand celle-ci est en
//   FR, NL, DE ou EN ; sinon (arabe, italien, portugais, espagnol) le
//   patient la choisit (français par défaut).
// Ce que le patient TAPE reste toujours en lettres latines (QR en ASCII).
// =====================================================================

import fr from './fr.js';
import en from './en.js';
import de from './de.js';
import nl from './nl.js';
import it from './it.js';
import pt from './pt.js';
import es from './es.js';
import ar from './ar.js';
import zh from './zh.js';

export const LANGUAGES = [
  { code: 'fr', name: 'Français', locale: 'fr-BE' },
  { code: 'en', name: 'English', locale: 'en-GB' },
  { code: 'de', name: 'Deutsch', locale: 'de-BE' },
  { code: 'nl', name: 'Nederlands', locale: 'nl-BE' },
  { code: 'it', name: 'Italiano', locale: 'it-IT' },
  { code: 'pt', name: 'Português', locale: 'pt-PT' },
  { code: 'es', name: 'Español', locale: 'es-ES' },
  // Arabe : écrit de droite à gauche ; chiffres occidentaux (0-9) pour les dates et les doses
  { code: 'ar', name: 'العربية', locale: 'ar-u-nu-latn', dir: 'rtl' },
  // Chinois simplifié : police chinoise du téléphone (une police complète pèserait plusieurs Mo)
  { code: 'zh', name: '中文', locale: 'zh-CN' },
];

/** Langues possibles pour les noms médicaux (celles des médecins et pharmacies en Belgique, + anglais). */
export const MED_LANGUAGES = ['fr', 'nl', 'de', 'en'];
const MED_STORAGE_KEY = 'qredo.medLang';

const DICTIONARIES = { fr, en, de, nl, it, pt, es, ar, zh };
const REFERENCE = 'fr'; // langue de référence (textes complets)
const DEFAULT_LANGUAGE = 'en'; // si la langue du téléphone n'est pas proposée
const STORAGE_KEY = 'qredo.lang';
const ATTRIBUTES = ['placeholder', 'aria-label', 'title', 'alt', 'content', 'value'];

const listeners = new Set();

const isSupported = (code) => typeof code === 'string' && Object.hasOwn(DICTIONARIES, code);

// ---------------------------------------------------------------------
// Choix de la langue (fonctionne aussi sous Node : pas de navigateur)
// ---------------------------------------------------------------------
function savedLanguage() {
  try {
    return globalThis.localStorage?.getItem(STORAGE_KEY) ?? null;
  } catch {
    return null;
  }
}

/** Langue enregistrée, sinon celle du téléphone ("nl-BE" -> nl), sinon anglais. */
function detectLanguage() {
  const saved = savedLanguage();
  if (isSupported(saved)) return saved;
  const nav = globalThis.navigator;
  const wanted = nav?.languages?.length ? nav.languages : [nav?.language];
  for (const tag of wanted) {
    const code = String(tag ?? '')
      .slice(0, 2)
      .toLowerCase();
    if (isSupported(code)) return code;
  }
  return DEFAULT_LANGUAGE;
}

let current = detectLanguage();
updateDocumentLang();

function updateDocumentLang() {
  const root = globalThis.document?.documentElement;
  if (!root) return;
  root.lang = current;
  root.dir = isRtl() ? 'rtl' : 'ltr'; // l'arabe retourne toute la mise en page
}

/** L'interface s'écrit-elle de droite à gauche (arabe) ? */
export function isRtl() {
  return LANGUAGES.find((l) => l.code === current)?.dir === 'rtl';
}

// ---------------------------------------------------------------------
// Langue des noms médicaux (seconde langue)
// ---------------------------------------------------------------------
function savedMedLanguage() {
  try {
    const v = globalThis.localStorage?.getItem(MED_STORAGE_KEY);
    return MED_LANGUAGES.includes(v) ? v : null;
  } catch {
    return null;
  }
}

/** Faut-il une seconde langue ? (interface hors FR / NL / DE / EN : arabe, italien…) */
export function needsMedLanguage() {
  return !MED_LANGUAGES.includes(current);
}

/** A-t-on déjà demandé au patient sa langue des noms médicaux ? */
export function hasChosenMedLanguage() {
  return !!savedMedLanguage();
}

/**
 * Langue du PAYS proposée par défaut : la première des langues du téléphone qui
 * soit FR / NL / DE / EN (ex. téléphone en chinois avec « nl-BE » en 2e langue
 * -> néerlandais), sinon le français (Belgique).
 */
export function suggestedMedLanguage() {
  const nav = globalThis.navigator;
  const wanted = nav?.languages?.length ? nav.languages : [nav?.language];
  for (const tag of wanted) {
    const code = String(tag ?? '').slice(0, 2).toLowerCase();
    if (MED_LANGUAGES.includes(code)) return code;
  }
  return 'fr';
}

/** Langue des noms médicaux : celle de l'interface si FR/NL/DE/EN, sinon le choix du patient (langue du pays par défaut). */
export function getMedLanguage() {
  if (!needsMedLanguage()) return current;
  return savedMedLanguage() || suggestedMedLanguage();
}

export function setMedLanguage(code) {
  if (!MED_LANGUAGES.includes(code)) return;
  try {
    globalThis.localStorage?.setItem(MED_STORAGE_KEY, code);
  } catch {
    /* mémoire indisponible : vaut pour cette visite */
  }
  medOverride = code;
  listeners.forEach((fn) => fn(current));
}
let medOverride = null; // choix fait pendant cette visite (navigation privée)
const medLanguage = () => (needsMedLanguage() ? medOverride || getMedLanguage() : current);

/** Texte dans la langue des noms médicaux (listes, suggestions). */
export function tm(key, params = {}) {
  const lang = medLanguage();
  const text = DICTIONARIES[lang][key] ?? DICTIONARIES[REFERENCE][key] ?? key;
  return text.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match));
}

export function getLanguage() {
  return current;
}

/** Format des nombres et des dates de la langue courante (ex. "nl-BE"). */
export function getLocale() {
  return LANGUAGES.find((l) => l.code === current).locale;
}

/** Change la langue, la mémorise et prévient l'application. */
export function setLanguage(code) {
  if (!isSupported(code) || code === current) return;
  current = code;
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, code);
  } catch {
    /* mémoire indisponible (navigation privée) : la langue vaut pour cette visite */
  }
  updateDocumentLang();
  listeners.forEach((fn) => fn(code));
}

/** Appelle fn(code) à chaque changement de langue. */
export function onLanguageChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// ---------------------------------------------------------------------
// Traduction
// ---------------------------------------------------------------------
/**
 * Texte traduit. Les {noms} sont remplacés par les paramètres :
 * t('import.doneQr', { who: 'DUPONT Jean' }).
 * Repli : français, puis la clé elle-même (visible = facile à repérer).
 */
export function t(key, params = {}) {
  const text = DICTIONARIES[current][key] ?? DICTIONARIES[REFERENCE][key] ?? key;
  return text.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match));
}

/** Texte dans une langue donnée, quelle que soit celle de l'interface (ex. synthèse anglaise du PDF). */
export function tl(lang, key, params = {}) {
  const text = DICTIONARIES[lang]?.[key] ?? DICTIONARIES[REFERENCE][key] ?? key;
  return text.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match));
}

/** Le même texte dans toutes les langues (français d'abord). */
export function translationsOf(key) {
  return LANGUAGES.map((l) => DICTIONARIES[l.code][key]).filter(Boolean);
}

/** Traduit les éléments marqués data-i18n* dans root (et root lui-même). */
export function applyTranslations(root = globalThis.document) {
  if (!root?.querySelectorAll) return;
  const all = (selector) => [...(root.matches?.(selector) ? [root] : []), ...root.querySelectorAll(selector)];

  for (const el of all('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of all('[data-i18n-html]')) el.innerHTML = t(el.dataset.i18nHtml);
  // Langue des noms médicaux : 2e ligne des listes (cachée si même langue), valeurs des suggestions
  const sameLang = medLanguage() === current;
  for (const el of all('[data-i18n-med]')) {
    el.textContent = tm(el.dataset.i18nMed);
    el.lang = medLanguage();
    el.hidden = sameLang;
  }
  for (const el of all('[data-i18n-med-value]')) el.setAttribute('value', tm(el.dataset.i18nMedValue));
  for (const attr of ATTRIBUTES) {
    const data = `data-i18n-${attr}`;
    for (const el of all(`[${data}]`)) el.setAttribute(attr, t(el.getAttribute(data)));
  }
}
