import { Find, LABEL, Type, isSecret } from '../core';

/** Small DOM helper. Text is always set as text, never as HTML. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

/** Enough of a secret to recognize it, never the whole thing. */
export const shown = (f: Find) => (isSecret(f.type) ? `${f.value.slice(0, 4)}••••••` : f.value);

/** Semantic color group for a find. Color is never the only signal. */
export function tone(type: Type): 'secret' | 'identity' | 'org' {
  if (isSecret(type) || type === 'CARD' || type === 'BANK' || type === 'CRYPTO' || type === 'ID' || type === 'HEALTH') return 'secret';
  if (type === 'ORG' || type === 'ADDRESS' || type === 'IP' || type === 'HOST' || type === 'DEVICE' || type === 'VEHICLE') return 'org';
  return 'identity';
}

/** One row per unique value, secrets first. With `toggle`, each row can be kept or hidden. */
export function foundList(finds: Find[], keep: Set<string>, toggle?: (value: string, event: Event) => void) {
  const unique = [...new Map(finds.map((f) => [f.value, f])).values()]
    .sort((a, b) => Number(isSecret(b.type)) - Number(isSecret(a.type)));
  return el('ul', { className: 'found' }, ...unique.map((f) => {
    const kept = keep.has(f.value);
    const kind = tone(f.type);
    const dot = el('span', { className: `dot ${kind}` });
    dot.setAttribute('aria-hidden', 'true');
    const row = el('li', {},
      dot,
      el('span', { className: isSecret(f.type) ? 'type secret' : 'type' }, LABEL[f.type]),
      el('span', { className: kept ? 'value kept' : 'value', title: shown(f) }, shown(f)));
    if (toggle) {
      const button = el('button', { type: 'button', className: 'link', onclick: (e) => toggle(f.value, e) }, kept ? 'Hide' : 'Keep');
      button.setAttribute('aria-label', `${kept ? 'Hide' : 'Keep'} ${shown(f)}`);
      button.dataset.value = f.value;
      row.append(button);
    }
    return row;
  }));
}

export const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`;
