// Turns what the model tagged into finds, and drops its common false alarms.
import { Find, Type, isOrdinary } from '../core';

export interface Span { start: number; end: number; kind: string }

// The model's softer "_L2" tags and its web links are left out: in testing they added
// false alarms and nothing the rules did not already catch.
const TYPES: Record<string, Type> = {
  PERSON: 'PERSON', EMAIL: 'EMAIL', PHONE: 'PHONE', ADDRESS: 'ADDRESS', ORG: 'ORG', USERNAME: 'USER',
  ID_NUMBER: 'ID', FINANCIAL: 'BANK', DATE_OF_BIRTH: 'DOB', SECRET: 'SECRET',
};

const LABEL_TOKEN = /\\?\[[A-Z]+_\d+\\?\]/g;
// Scripts written with spaces, where half a word can safely be grown to the whole word.
const WORDY = /[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}\p{N}_]/u;
const DENSE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
const ID_WORD = /(\b(id|no|num|number|nr|account|acct|a\/c|ref|card|passport|licen[cs]e|policy|member|employee|customer|case|badge|roll|reg)\b|#|№)[^\n]{0,12}$/i;
const VERSION_OR_ADDRESS = /^v?\d{1,3}(\.\d+){2,}(:\d+)?$/i;
const DECIMAL = /^\d+\.\d+(e[+-]?\d+)?$/i;
const HASH = /^(?=.*[a-f])[0-9a-f]{7,64}$/;
const BIRTH = /born|birth|d\.?o\.?b|bday|geb(\.|oren)|\bn[ée]e?\b|naci|nasc|\bnat[oa]\b|urodz|生年月日|出生|생년월일|जन्म/i;
const MONTH = 'jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec';
const FULL_DATE = new RegExp(`\\d{1,4}[-/.]\\d{1,2}[-/.]\\d{2,4}|\\d{1,2}(st|nd|rd|th)?[ -](${MONTH})[a-z]*[ -,]+\\d{2,4}|(${MONTH})[a-z]* \\d{1,2}(st|nd|rd|th)?,? \\d{4}`, 'i');
const PLACEHOLDER = /^<|your[-_ ]|x{4,}|\*{4,}|^\$|^(var|env|process|config|secrets|self|this)\./i;

/** Grows a span to the edges of the words it cuts into, and trims loose punctuation. */
function edges(text: string, start: number, end: number): [number, number] {
  while (start > 0 && WORDY.test(text[start - 1]) && WORDY.test(text[start] ?? '')) start--;
  while (end < text.length && WORDY.test(text[end]) && WORDY.test(text[end - 1] ?? '')) end++;
  while (start < end && /[\s,;:!?]/.test(text[start])) start++;
  while (start < end && /[\s.,;:!?]/.test(text[end - 1])) end--;
  return [start, end];
}

/** Cuts out labels that are already in the text, so "[PERSON_1]" is never hidden twice. */
function outsideLabels(text: string, start: number, end: number): [number, number][] {
  const parts: [number, number][] = [];
  for (const label of text.matchAll(LABEL_TOKEN)) {
    const from = label.index, to = from + label[0].length;
    if (to <= start || from >= end) continue;
    if (from > start) parts.push([start, from]);
    start = to;
  }
  if (start < end) parts.push([start, end]);
  return parts;
}

function plausible(text: string, start: number, value: string, type: Type, hasPerson: boolean): boolean {
  const letters = value.match(/[\p{L}\p{N}]/gu)?.length ?? 0;
  if (letters < 2 && !DENSE.test(value)) return false;
  const before = text.slice(Math.max(0, start - 30), start);
  switch (type) {
    case 'ID':
    case 'BANK': {
      const digits = value.match(/\d/g)?.length ?? 0;
      const labelled = ID_WORD.test(before);
      if (/isbn/i.test(before + value) || VERSION_OR_ADDRESS.test(value) || DECIMAL.test(value)) return false;
      if (HASH.test(value) && !labelled) return false;
      if (type === 'BANK' && /^[\w.-]+@[A-Za-z][A-Za-z0-9]+$/.test(value)) return true; // UPI ID
      return digits >= 6 || (labelled && digits >= 3);
    }
    case 'ADDRESS': return /\p{L}/u.test(value);
    case 'DOB': return (/\d/.test(value) && BIRTH.test(text)) || (FULL_DATE.test(value) && hasPerson);
    case 'SECRET':
    case 'USER': return !PLACEHOLDER.test(value);
    case 'PERSON':
    case 'ORG': return !isOrdinary(value);
    default: return true;
  }
}

export function toFinds(text: string, spans: Span[]): Find[] {
  const hasPerson = spans.some((s) => s.kind === 'PERSON');
  const out: Find[] = [];
  for (const span of spans) {
    const type = TYPES[span.kind];
    if (!type) continue;
    for (const [from, to] of outsideLabels(text, ...edges(text, span.start, span.end))) {
      const [start, end] = edges(text, from, to);
      const value = text.slice(start, end);
      if (start < end && plausible(text, start, value, type, hasPerson)) out.push({ start, end, type, value });
    }
  }
  return out;
}
