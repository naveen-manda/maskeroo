// The model's tokenizer: tidy the characters, split on spaces, then pick the likeliest word pieces.
// Every piece remembers which part of the original text it came from.

export interface TokenizerFile {
  normalizer: { precompiled_charsmap: string };
  model: { unk_id: number; vocab: [string, number][] };
}

export interface Token { id: number; start: number; end: number }

interface Char { ch: string; start: number; end: number }

const SPECIAL = /^<(s|\/s|pad|unk|mask)>$/; // never produced from what a person typed
const SPACE = /\p{White_Space}/u;

export function createTokenizer(file: TokenizerFile) {
  // The character table is a compact trie (4 bytes of size, the trie, then the replacement strings).
  const table = Uint8Array.from(atob(file.normalizer.precompiled_charsmap), (c) => c.charCodeAt(0));
  const view = new DataView(table.buffer);
  const units = new Uint32Array(view.getUint32(0, true) / 4);
  for (let i = 0; i < units.length; i++) units[i] = view.getUint32(4 + i * 4, true);
  const strings = table.subarray(4 + units.length * 4);
  const jump = (unit: number) => ((unit >>> 10) << ((unit & 512) >>> 6)) >>> 0;

  const utf8 = new TextEncoder();
  const decoder = new TextDecoder();
  const seen = new Map<string, string | null>();

  /** The replacement for the shortest known prefix of `piece`, as the reference library does it. */
  function lookup(piece: string): string | null {
    let found = seen.get(piece);
    if (found !== undefined) return found;
    found = null;
    let at = jump(units[0]);
    for (const byte of utf8.encode(piece)) {
      if (!byte) break;
      at = (at ^ byte) >>> 0;
      const unit = units[at];
      if (unit === undefined || (unit & 0x800000ff) >>> 0 !== byte) break;
      at = (at ^ jump(unit)) >>> 0;
      if (unit & 256) {
        const from = units[at] & 0x7fffffff;
        found = decoder.decode(strings.subarray(from, strings.indexOf(0, from)));
        break;
      }
    }
    if (seen.size < 5000) seen.set(piece, found);
    return found;
  }

  const ids = new Map<string, number>();
  let longest = 0;
  let lowest = Infinity;
  file.model.vocab.forEach(([piece, score], id) => {
    lowest = Math.min(lowest, score);
    if (SPECIAL.test(piece)) return;
    ids.set(piece, id);
    longest = Math.max(longest, [...piece].length);
  });
  const scores = file.model.vocab.map((entry) => entry[1]);
  const unknown = file.model.unk_id;
  const unknownScore = lowest - 10;

  const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

  function normalise(text: string): Char[] {
    const out: Char[] = [];
    const push = (value: string, start: number, end: number) => {
      for (const ch of value) out.push({ ch, start, end });
    };
    for (const { segment, index } of graphemes.segment(text)) {
      const whole = utf8.encode(segment).length < 6 ? lookup(segment) : null;
      if (whole !== null) {
        push(whole, index, index + segment.length);
        continue;
      }
      let at = index;
      for (const ch of segment) {
        push(lookup(ch) ?? ch, at, at + ch.length);
        at += ch.length;
      }
    }
    return out;
  }

  /** Best split of one word into pieces (Viterbi). Runs of unknown characters become one token. */
  function split(word: Char[], out: Token[]) {
    const n = word.length;
    const best = new Array<number>(n + 1).fill(-Infinity);
    const from = new Array<number>(n + 1);
    const id = new Array<number>(n + 1);
    best[0] = 0;
    const offer = (start: number, end: number, token: number, score: number) => {
      if (score > best[end]) { best[end] = score; from[end] = start; id[end] = token; }
    };
    for (let i = 0; i < n; i++) {
      let piece = '';
      let single = false;
      for (let j = i; j < n && j - i < longest; j++) {
        piece += word[j].ch;
        const token = ids.get(piece);
        if (token === undefined) continue;
        offer(i, j + 1, token, best[i] + scores[token]);
        if (j === i) single = true;
      }
      if (!single) offer(i, i + 1, unknown, best[i] + unknownScore);
    }
    const path: Token[] = [];
    for (let end = n; end > 0; end = from[end]) {
      const next = path[path.length - 1];
      if (id[end] === unknown && next?.id === unknown) next.start = word[from[end]].start;
      else path.push({ id: id[end], start: word[from[end]].start, end: word[end - 1].end });
    }
    for (let i = path.length - 1; i >= 0; i--) out.push(path[i]);
  }

  return {
    encode(text: string): Token[] {
      const out: Token[] = [];
      let word: Char[] = [];
      const flush = () => {
        if (word.length) split(word, out);
        word = [];
      };
      for (const char of normalise(text)) {
        if (SPACE.test(char.ch)) { flush(); continue; }
        if (char.ch === '▁') flush();
        else if (!word.length) word.push({ ch: '▁', start: char.start, end: char.end });
        word.push(char);
      }
      flush();
      return out;
    },
  };
}
