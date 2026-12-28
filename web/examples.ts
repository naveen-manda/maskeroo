// The examples below the tool run through the real engine, so they never promise more than it does.
import { Vault, detect, hide } from '../packages/core';
import { el, tone } from '../packages/ui/ui';
import type { Type } from '../packages/core';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const token = (label: string) => {
  const type = (label.match(/^\[([A-Z]+)_/)?.[1] ?? 'PERSON') as Type;
  return el('span', { className: `token ${tone(type)}` }, el('span', { className: 'label' }, label));
};

/** Walk text with [TOKEN] labels and paint restored values with the local underline. */
export function restoredNodes(text: string, vault: Vault, withSecrets = true) {
  const nodes: (Node | string)[] = [];
  const re = /\\?\[\s*([A-Za-z]+)(?:\\?_)(\d+)\s*\\?\]/g;
  let at = 0;
  for (const match of text.matchAll(re)) {
    if (match.index > at) nodes.push(text.slice(at, match.index));
    const label = `[${match[1].toUpperCase()}_${match[2]}]`;
    const entry = vault[label];
    if (!entry || (!withSecrets && (entry.type === 'KEY' || entry.type === 'PASSWORD' || entry.type === 'SECRET'))) {
      nodes.push(token(label));
    } else {
      nodes.push(el('span', { className: 'restored', title: `Restored locally from ${label}` }, entry.value));
    }
    at = match.index + match[0].length;
  }
  if (at < text.length) nodes.push(text.slice(at));
  return nodes;
}

function roundTrip() {
  const pasted = 'Meera Iyer (meera.iyer@northwind.in) says her order to 14 Lake View Road, Pune 411045 never arrived.';
  const reply = 'Dear [PERSON_1], I am sorry your order has not reached [ADDRESS_1]. I will send the tracking link to [EMAIL_1] today.';
  const vault: Vault = {};
  const { parts } = hide(pasted, detect(pasted), vault);

  $('trip-paste').replaceChildren(...parts.map((p) => (p.find ? el('span', { className: `mark ${tone(p.find.type)}` }, p.find.value) : p.text)));
  $('trip-answer').replaceChildren(...reply.split(/(\[[A-Z]+_\d+\])/).map((piece, i) => (i % 2 ? token(piece) : piece)));
  $('trip-back').replaceChildren(...restoredNodes(reply, vault));
}

function playClips() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const video of document.querySelectorAll<HTMLVideoElement>('.clips video')) {
    video.muted = true;
    if (reduce) {
      video.removeAttribute('autoplay');
      video.pause();
      video.controls = true;
    } else {
      video.play().catch(() => { video.controls = true; });
    }
  }
}

export function examples() {
  roundTrip();
  playClips();
}
