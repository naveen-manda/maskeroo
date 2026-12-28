// Detect, hide and restore. No browser code in this package.
import { seedFinds } from './bip39';
import { healthFinds } from './health';
import { nameFinds, mentions } from './names';
import { patternFinds } from './patterns';
import { tableFinds } from './tables';
import { Find, PRIORITY, Type, isSecret } from './types';

export { LABEL, isSecret } from './types';
export { mentions, isOrdinary } from './names';
export type { Find, Type } from './types';

export interface Entry { value: string; type: Type }
export type Vault = Record<string, Entry>; // "[EMAIL_1]" -> entry
export interface Part { text: string; find?: Find; token?: string }

/** `extra` holds finds from elsewhere (the model), merged the same way as the rules. */
export function detect(text: string, words: string[] = [], extra: Find[] = []): Find[] {
  const all = [...patternFinds(text), ...healthFinds(text), ...tableFinds(text), ...seedFinds(text), ...extra];
  all.push(...nameFinds(text, all.filter((f) => f.type === 'EMAIL').map((f) => f.value)));
  for (const word of words) all.push(...mentions(text, word, 'TERM'));

  // A name or handle inside an email or UPI ID is part of that value, not a second find.
  const covered = all.filter((f) => f.type === 'EMAIL' || f.type === 'BANK' || f.type === 'HOST');
  const kept = all.filter((f) => (f.type !== 'PERSON' && f.type !== 'USER') || !covered.some((c) => f.start >= c.start && f.end <= c.end));

  // Merge overlaps into their union so no part of a value is left visible.
  kept.sort((a, b) => a.start - b.start || b.end - a.end);
  const merged: Find[] = [];
  for (const find of kept) {
    const last = merged[merged.length - 1];
    if (last && find.start < last.end) {
      if (PRIORITY.indexOf(find.type) < PRIORITY.indexOf(last.type)) last.type = find.type;
      last.end = Math.max(last.end, find.end);
      last.value = text.slice(last.start, last.end);
    } else merged.push({ ...find });
  }
  return merged;
}

/** Replaces finds with stable labels and records them in the vault. Values in `keep` stay visible. */
export function hide(text: string, finds: Find[], vault: Vault, keep: Set<string> = new Set()) {
  const parts: Part[] = [];
  let safe = '';
  let at = 0;
  for (const find of finds) {
    const before = text.slice(at, find.start);
    if (before) parts.push({ text: before });
    let token: string | undefined;
    if (!keep.has(find.value)) {
      token = Object.keys(vault).find((t) => vault[t].value === find.value);
      if (!token) {
        let n = 1;
        do token = `[${find.type}_${n++}]`;
        while (vault[token] || text.includes(token)); // never reuse a label already in the text
        vault[token] = { value: find.value, type: find.type };
      }
    }
    parts.push({ text: token ?? find.value, find, token });
    safe += before + (token ?? find.value);
    at = find.end;
  }
  const rest = text.slice(at);
  if (rest) parts.push({ text: rest });
  return { safe: safe + rest, parts };
}

/** Puts real values back. Secrets stay as labels unless asked for. */
export function restore(text: string, vault: Vault, withSecrets = false): string {
  // AI tools sometimes escape brackets or change case: \[email_1\]
  return text.replace(/\\?\[\s*([A-Za-z]+)(?:\\?_)(\d+)\s*\\?\]/g, (match, type: string, n: string) => {
    const entry = vault[`[${type.toUpperCase()}_${n}]`];
    if (!entry || (isSecret(entry.type) && !withSecrets)) return match;
    return entry.value;
  });
}
