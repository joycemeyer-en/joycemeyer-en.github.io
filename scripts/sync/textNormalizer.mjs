/**
 * English text normalization, search token preparation, and date formatting.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const AUTOCORRECT_WORDS_PATH = path.resolve(__dirname, '../../config/autocorrect-words.json');

function readJsonDict(filePath) {
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function loadAutocorrectWords(filePath = AUTOCORRECT_WORDS_PATH) {
  const remoteCandidates = [
    process.env.ENRICHMENT_SOURCE_DIR
      ? path.join(process.env.ENRICHMENT_SOURCE_DIR, 'data', 'en_autocorrect_words.json')
      : null,
    new URL('../../.enrichment-source/data/en_autocorrect_words.json', import.meta.url),
    new URL('../../../JoyceMeyerAPI/data/en_autocorrect_words.json', import.meta.url),
  ].filter(Boolean);
  let remote = {};
  for (const candidate of remoteCandidates) {
    const loaded = readJsonDict(candidate);
    if (Object.keys(loaded).length > 0) {
      remote = loaded;
      break;
    }
  }
  const local = fs.existsSync(filePath) ? readJsonDict(filePath) : {};
  return { ...remote, ...local };
}

const ENGLISH_WORD_DICT = loadAutocorrectWords();

/**
 * Applies whole-word dictionary replacements from config/autocorrect-words.json.
 * @param {string} text
 * @param {Record<string, string>} [dict]
 * @returns {string}
 */
export function applyEnglishWordDictionary(text, dict = ENGLISH_WORD_DICT) {
  let out = String(text || '');
  const entries = Object.entries(dict || {}).filter(([k, v]) => k && typeof v === 'string');
  if (entries.length === 0) return out;
  entries.sort(([a], [b]) => b.length - a.length);
  const pattern = entries.map(([k]) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(${pattern})(?![\\p{L}\\p{N}])`, 'gu');
  return out.replace(re, (m) => (Object.hasOwn(dict, m) ? dict[m] : m));
}

const ENGLISH_WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const ENGLISH_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function normalizeEnglish(input) {
  if (!input) return '';
  return String(input)
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[’']/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildSearchableEnglish(input) {
  const norm = normalizeEnglish(input);
  if (!norm) return '';
  const noPunct = norm.replace(/['’.,!?;:()"]/g, ' ').replace(/\s+/g, ' ').trim();
  return Array.from(new Set([norm, noPunct])).join(' ');
}

export function formatEnglishDate(isoDate) {
  const raw = String(isoDate || '').slice(0, 10);
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    return { formatted: raw || 'Unknown Date', shortDate: raw, iso: raw };
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  const weekday = ENGLISH_WEEKDAYS[dt.getUTCDay()];
  const monthName = ENGLISH_MONTHS[month - 1] || String(month);
  const shortDate = `${weekday}, ${monthName.slice(0, 3)} ${day}, ${year}`;
  return {
    formatted: `${weekday}, ${monthName} ${day}, ${year}`,
    shortDate,
    iso: raw,
  };
}

const ENGLISH_SAFE_FIXES = [
  [/\bteh\b/g, 'the'],
  [/\bTeh\b/g, 'The'],
  [/\brecieve\b/g, 'receive'],
  [/\bRecieve\b/g, 'Receive'],
  [/\brecieved\b/g, 'received'],
  [/\bRecieved\b/g, 'Received'],
  [/\bseperate\b/g, 'separate'],
  [/\bSeperate\b/g, 'Separate'],
  [/\boccured\b/g, 'occurred'],
  [/\buntill\b/g, 'until'],
  [/\bwich\b/g, 'which'],
];

/**
 * Automatically normalizes English display text (Unicode NFC, invisible characters,
 * stray spaces before punctuation, and unambiguous common typos).
 * Preserves proper names, technical identifiers, and line breaks.
 * @param {string} input
 * @returns {string}
 */
export function autoCorrectEnglishText(input) {
  if (!input) return '';
  let out = String(input)
    .normalize('NFC')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/\u00A0|&nbsp;/gi, ' ')
    .replace(/&hellip;/gi, '…')
    .replace(/&mdash;/gi, ' - ')
    .replace(/&ndash;/gi, ' – ')
    .replace(/[ \t]*—[ \t]*/g, ' - ')
    .replace(/([A-Za-z0-9])…([A-Za-z0-9])/g, '$1… $2')
    .replace(/([^.])\.\.(?!\.)/g, '$1.')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/ +([,.;:!?])/g, '$1')
    .replace(/\([ \t]+/g, '(')
    .replace(/[ \t]+\)/g, ')')
    .replace(/«[ \t]+/g, '«')
    .replace(/[ \t]+»/g, '»');
  for (const [pattern, replacement] of ENGLISH_SAFE_FIXES) {
    out = out.replace(pattern, replacement);
  }
  out = applyEnglishWordDictionary(out);
  return out.trim();
}
