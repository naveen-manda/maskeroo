// People's names: a name list, plus the words around a name that give it away.
import { AMBIGUOUS, FIRST, LAST, STOP } from './name-lists';
import type { Find } from './types';

interface Word { start: number; end: number; text: string; key: string; cap: boolean }

export const nameKey = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/’/g, "'").toLowerCase();
const MONTHS = new Set(['may', 'june', 'april', 'august', 'summer', 'autumn', 'spring', 'winter']);
const PARTICLES = new Set(['van', 'von', 'de', 'der', 'den', 'da', 'del', 'di', 'du', 'la', 'le', 'bin', 'binti', 'al', 'ibn', 'el', 'st']);
const MAILBOXES = new Set(['info', 'support', 'admin', 'sales', 'team', 'contact', 'hello', 'mail', 'email', 'noreply', 'reply', 'billing', 'help', 'office', 'service', 'account', 'accounts', 'security', 'careers', 'jobs', 'press', 'legal', 'finance', 'test', 'user', 'root', 'webmaster', 'news', 'hr', 'dev', 'api', 'no']);

/** A word that is never a name, singular or plural. */
const stopped = (key: string) => STOP.has(key) || (key.endsWith('s') && STOP.has(key.slice(0, -1)) && !FIRST.has(key) && !LAST.has(key));

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** True when every word is an everyday word and none is on the name lists. */
export const isOrdinary = (value: string) => {
  const words = nameKey(value).split(/[^\p{L}\p{N}']+/u).filter(Boolean);
  return words.every((key) => stopped(key) && !FIRST.has(key) && !LAST.has(key));
};

/** Every whole-word mention of `word`, ignoring case. */
export function mentions(text: string, word: string, type: Find['type']): Find[] {
  const body = word.trim().split(/\s+/).map(escape).join('\\s+');
  if (!body) return [];
  const re = new RegExp(`(?<![\\p{L}\\p{N}_])${body}(?![\\p{L}\\p{N}_])`, 'giu');
  return [...text.matchAll(re)].map((m) => ({ start: m.index, end: m.index + m[0].length, type, value: m[0] }));
}

function wordsOf(text: string): Word[] {
  return [...text.matchAll(/\p{L}[\p{L}\p{M}]*(?:['’-]\p{L}[\p{L}\p{M}]*)*/gu)].map((m) => {
    const word = m[0].replace(/['’]s$/i, '').replace(/-(?:san|sama|kun|chan|sensei|ji)$/i, '');
    return { start: m.index, end: m.index + word.length, text: word, key: nameKey(word), cap: /^\p{Lu}/u.test(word) };
  });
}

// ---- Names recognized from the list ----
function listedNames(text: string, add: (start: number, end: number) => void) {
  const words = wordsOf(text);
  const joined = (a: Word, b?: Word) => {
    if (!b) return false;
    const between = text.slice(a.end, b.start);
    return /^[ \t]+$/.test(between) || (a.text.length === 1 && /^\.[ \t]*$/.test(between));
  };
  const part = (w?: Word) => !!w && w.cap && !STOP.has(w.key);

  /** Takes in following capitalized words: middle names, surnames, "van der". */
  const extend = (i: number) => {
    let j = i;
    while (j - i < 4) {
      const next = words[j + 1];
      if (!joined(words[j], next)) break;
      if (part(next)) j++;
      else {
        let k = j + 1;
        while (words[k] && PARTICLES.has(words[k].key) && joined(words[k], words[k + 1])) k++;
        if (k === j + 1 || !part(words[k])) break;
        j = k;
      }
    }
    return j;
  };
  /** Takes in initials before a name: "R. K. Narayan". */
  const back = (i: number) => {
    let j = i;
    while (j > 0 && words[j - 1].text.length === 1 && words[j - 1].cap && words[j - 1].key !== 'i' && words[j - 1].key !== 'a' && joined(words[j - 1], words[j])) j--;
    return j;
  };

  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const next = joined(w, words[i + 1]) ? words[i + 1] : undefined;
    const first = FIRST.has(w.key);
    const last = LAST.has(w.key);
    if (!first && !last) continue;
    const acronym = w.text.length <= 3 && w.text === w.text.toUpperCase() && words.length > 1;
    const sure = !acronym && !AMBIGUOUS.has(w.key) && !STOP.has(w.key);

    let from = -1;
    let to = i;
    if (w.cap && sure) {
      from = back(i);
      // A surname pulls in the capitalized word before it: "Thulani Mbeki".
      if (!first && from === i && i > 0 && part(words[i - 1]) && joined(words[i - 1], w)) from = i - 1;
      to = extend(i);
    } else if (w.cap && first && part(next) && (LAST.has(next!.key) || (FIRST.has(next!.key) && !AMBIGUOUS.has(next!.key)))) {
      from = back(i); // "Will Smith", "Mark Johnson"
      to = extend(i);
    } else if (!w.cap && sure && w.key.length >= (first ? 4 : 5)) {
      from = i; // typed without capitals: "naveen"
      if (next && !next.cap && LAST.has(next.key) && !AMBIGUOUS.has(next.key) && !STOP.has(next.key)) to = i + 1;
    }
    if (from < 0) continue;
    add(words[from].start, words[to].end);
    i = to;
  }
}

// ---- Names recognized from the words around them ----
const NAME = "\\p{Lu}[\\p{L}\\p{M}'’-]*(?:\\.[ \\t]*\\p{Lu}[\\p{L}\\p{M}'’-]*|(?:[ \\t]+(?:van|von|der|den|de|da|del|di|du|bin|al)){0,2}[ \\t]+\\p{Lu}[\\p{L}\\p{M}'’-]*){0,3}";
const either = (words: string) => words.split('|').map((w) => `[${w[0].toUpperCase()}${w[0]}]${w.slice(1)}`).join('|');
const CUES = [
  `\\b(?:${either('hi|hello|hey|dear|hii|namaste')})[ \\t]+(${NAME})`,
  `(${NAME})-(?:san|sama|sensei|ji)\\b`,
  `\\b(?:Mr|Mrs|Ms|Miss|Mx|Dr|Prof|Herr|Frau|Mme|Mlle|Sra?|Señor|Señora|Shri|Smt|Sri|Kum|Capt|Col|Justice|Advocate|Adv)\\.?[ \\t]+(${NAME})`,
  `\\b(?:${either('my name is|name is|myself')})[ \\t]+(${NAME})`,
  `\\b(?:${either('i am|this is')}|[Ii]['’]m)[ \\t]+(${NAME})(?=[ \\t]*(?:[,.!\\n(]|$| from | and | at | here))`,
  `\\b(?:${either('reviewer|account name|student|client|patient|customer|employee|candidate|tenant|applicant|contact person|contact|attn|attention|from|to|cc|bcc|assignee|reporter|author|owner|manager|witness|plaintiff|defendant|buyer|seller|guardian|nominee|spouse|father|mother|signed by|prepared by|approved by')})[ \\t]*:[ \\t]*(${NAME})`,
  `\\b(?:${either('my|our|his|her|their')})[ \\t]+(?:boss|manager|colleague|coworker|client|friend|wife|husband|partner|son|daughter|brother|sister|mother|father|mom|dad|doctor|lawyer|landlord|tenant|assistant|student|teacher|neighbou?r|patient)[ \\t]*,?[ \\t]+(${NAME})`,
  `(?:\\b(?:${either('son of|daughter of|wife of|husband of|father of|mother of')})|\\b[SsDdWw]\\/[Oo])[ \\t]+(?:(?:Mr|Late|Shri)\\.?[ \\t]+)?(${NAME})`,
  `\\b(?:${either('thanks|thank you|regards|best regards|kind regards|warm regards|best|sincerely|cheers|yours truly|respectfully')})[,!.]?[ \\t]*\\r?\\n[ \\t]*(${NAME})[ \\t]*(?=\\r?\\n|$)`,
  `\\b(?:${either('surname|given name|family name|first name|last name|review for|feedback for|reference for|on behalf of')})[ \\t]*:?[ \\t]+(${NAME})`,
  '\\b(?:yo|hey|hi),? (?:it[\u2019\']?s|this is) ([a-z]{3,})(?![a-z])',
  '\\b([a-z]{3,})[ \\t]+makes[ \\t]+\\d{2,3}k\\b',
  // Two or three capitalized words after a word that usually introduces a person.
  `\\b(?:${either('with|from|by|to|for|and|ask|asked|call|called|email|emailed|tell|told|meet|met|cc|invite|invited')})[ \\t]+(\\p{Lu}\\p{Ll}+(?:[ \\t]+\\p{Lu}\\p{Ll}+){1,2})(?![\\p{L}])`,
];
const LABELED_NAME = /(?<!(?:file|user|host|domain|display|event|package|branch|repo|project|product|app|table|column|field|class|variable|key|company|brand|server|bucket|service)[ _-]?)\b(?:full[ _]|first[ _]|last[ _])?name["']?[ \t]*[:=][ \t]*["']?(\p{L}[\p{L}\p{M}'’-]*(?:[ \t]+\p{L}[\p{L}\p{M}'’.-]*){0,3})/giu;

function cuedNames(text: string, add: (start: number, end: number) => void) {
  /** Drops words from either end that cannot be part of a name. */
  const trimmed = (start: number, end: number, everyWord: boolean) => {
    const words = wordsOf(text.slice(start, end));
    if (everyWord && words.some((w) => stopped(w.key))) return;
    while (words.length && stopped(words[0].key)) words.shift();
    while (words.length && stopped(words[words.length - 1].key)) words.pop();
    if (words.length && words.some((w) => w.text.length > 1)) add(start + words[0].start, start + words[words.length - 1].end);
  };
  CUES.forEach((source, i) => {
    for (const match of text.matchAll(new RegExp(source, 'gdu'))) {
      const [start, end] = match.indices![1]!;
      trimmed(start, end, i === CUES.length - 1);
    }
  });
  for (const match of text.matchAll(new RegExp(LABELED_NAME.source, 'gidu'))) {
    const [start, end] = match.indices![1]!;
    trimmed(start, end, false);
  }
  // "send it to Mark." A name that is also a word, right after a word that points at a person.
  for (const match of text.matchAll(/\b(?:to|with|from|ask|tell|email|call|meet|cc|and)[ \t]+(\p{Lu}\p{Ll}+)(?=[ \t]*(?:[?.!,;:)]|$))/gdmu)) {
    const [start, end] = match.indices![1]!;
    const key = nameKey(match[1]);
    if (FIRST.has(key) && AMBIGUOUS.has(key) && !MONTHS.has(key)) add(start, end);
  }
  // The whole text is a few capitalized words, such as a name typed on its own.
  const alone = text.trim();
  if (/^\p{Lu}[\p{L}\p{M}'’-]{2,}(?:[ \t]+\p{Lu}[\p{L}\p{M}'’.-]*){0,3}$/u.test(alone)) {
    const start = text.indexOf(alone);
    trimmed(start, start + alone.length, true);
  }
}

export function nameFinds(text: string, emails: string[]): Find[] {
  const finds: Find[] = [];
  const add = (start: number, end: number) => finds.push({ start, end, type: 'PERSON', value: text.slice(start, end) });
  listedNames(text, add);
  cuedNames(text, add);

  const parts = new Set<string>();
  // "priya.sharma@acme.com" tells us to look for Priya and Sharma elsewhere.
  for (const email of emails) {
    const pieces = email.split('@')[0].split(/[._+-]/).filter((p) => /^\p{L}{3,}$/u.test(p));
    for (const piece of pieces) {
      const key = nameKey(piece);
      if (!MAILBOXES.has(key) && !STOP.has(key) && (pieces.length > 1 || FIRST.has(key) || LAST.has(key))) parts.add(piece);
    }
  }
  // Once a name is seen, hide its other mentions too, including the first name or surname alone.
  for (const find of finds) {
    for (const piece of find.value.split(/[ \t.]+/)) {
      const key = nameKey(piece);
      if (piece.length >= 3 && !STOP.has(key) && !AMBIGUOUS.has(key) && !PARTICLES.has(key)) parts.add(piece);
    }
  }
  for (const piece of parts) finds.push(...mentions(text, piece, 'PERSON'));
  return finds;
}
