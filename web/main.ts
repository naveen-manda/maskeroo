import { Find, Vault, detect, hide, mentions, restore } from '../packages/core';
import { count, el, foundList, shown, tone } from '../packages/ui/ui';
import { examples, restoredNodes } from './examples';
import { startModel } from './model';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const input = $<HTMLTextAreaElement>('input');
const answer = $<HTMLTextAreaElement>('answer');
const words = $<HTMLTextAreaElement>('words');
const safe = $('safe');
const backdrop = $('backdrop');
const copy = $<HTMLButtonElement>('copy');
const copyRestored = $<HTMLButtonElement>('copy-restored');
const secrets = $<HTMLInputElement>('secrets');
const status = $('status');

const SAMPLE = 'Send the Q3 invoice to Priya Sharma at priya@acme.com before Friday.';

const keep = new Set<string>(); // found values the person wants visible
const extra = new Set<string>(); // words clicked or selected, hidden for this text only
// Labels already copied keep their meaning until the page is closed. Never written to storage.
let sent: Vault = {};
let vault: Vault = {};
let finds: Find[] = [];
let safeText = '';
let restoredText = '';
let seen = new Set<string>();

words.value = localStorage.getItem('words') ?? '';
const wordList = () => words.value.split('\n').map((w) => w.trim()).filter(Boolean);

function toggle(value: string, focusList = true) {
  if (extra.delete(value)) keep.delete(value);
  else if (!keep.delete(value)) keep.add(value);
  render();
  if (focusList) document.querySelector<HTMLElement>(`#found [data-value="${CSS.escape(value)}"]`)?.focus();
}

function markAt(x: number, y: number) {
  return [...backdrop.querySelectorAll<HTMLElement>('.mark')].find((mark) => {
    const box = mark.getBoundingClientRect();
    return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
  }) ?? null;
}

/** Plain text in the safe pane, with each word clickable. */
const clickable = (text: string) => text.split(/([\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*)/u)
  .map((piece, i) => (i % 2 ? el('span', { className: 'word' }, piece) : document.createTextNode(piece)));

let model: ReturnType<typeof startModel> | null = null;

/** The model's finds for `text`. While it is still reading, what it found before stays hidden. */
function modelFinds(text: string): Find[] {
  if (!model) return [];
  const { text: read, finds } = model.last();
  return read === text ? finds : finds.flatMap((f) => mentions(text, f.value, f.type));
}

function paintBackdrop(text: string, list: Find[]) {
  const nodes: (Node | string)[] = [];
  let at = 0;
  for (const find of list) {
    if (find.start > at) nodes.push(text.slice(at, find.start));
    nodes.push(el('span', { className: `mark ${tone(find.type)}`, title: 'Click to keep or hide' }, find.value));
    at = find.end;
  }
  if (at < text.length) nodes.push(text.slice(at));
  backdrop.replaceChildren(...nodes);
  backdrop.scrollTop = input.scrollTop;
}

function tokenButton(part: { text: string; find: Find; token: string }, fresh: boolean) {
  const { value, type } = part.find;
  const button = el('button', {
    type: 'button',
    className: `token ${tone(type)}${fresh ? ' new' : ''}`,
    title: 'Show this again',
    onclick: () => toggle(value),
  }, el('span', { className: 'label' }, part.token), el('span', { className: 'raw' }, shown(part.find)));
  button.setAttribute('aria-label', `${part.token}, show original`);
  return button;
}

function render() {
  const text = input.value;
  model?.check(text);
  const started = performance.now();
  finds = detect(text, [...wordList(), ...extra], modelFinds(text));
  const ms = performance.now() - started;
  vault = { ...sent };
  const result = hide(text, finds, vault, keep);
  safeText = result.safe;
  paintBackdrop(text, finds);

  const now = new Set<string>();
  safe.replaceChildren(...(text ? result.parts.flatMap((part) => {
    if (!part.find) return clickable(part.text);
    const { value, type } = part.find;
    if (part.token) {
      now.add(value);
      return [tokenButton({ text: part.text, find: part.find, token: part.token }, !seen.has(value))];
    }
    const button = el('button', {
      type: 'button',
      className: `mark ${tone(type)}`,
      title: 'Hide this',
      onclick: () => toggle(value),
    }, part.text);
    return [button];
  }) : [el('span', { className: 'empty' }, 'The safe version appears here.')]));
  seen = now;

  const hidden = new Set(finds.filter((f) => !keep.has(f.value)).map((f) => f.value)).size;
  const kept = new Set(finds.filter((f) => keep.has(f.value)).map((f) => f.value)).size;
  const unique = new Set(finds.map((f) => f.value)).size;
  $('detected').textContent = text ? `${unique} detected` : '';
  $('latency').textContent = text ? `${ms < 10 ? ms.toFixed(1) : Math.round(ms)} ms local` : '';
  status.className = 'status';
  const note = !text ? 'Paste or type your text'
    : model?.state === 'loading' ? 'Loading the deeper check'
    : model?.state === 'off' ? 'Basic check only: the deeper check could not load'
    : model?.pending(text) && text.length > 1500 ? 'Still reading'
    : !finds.length ? 'No private details found'
    : kept ? `${count(hidden, 'detail')} hidden, ${kept} kept`
    : 'Type or paste. Click a highlight to keep it';
  status.textContent = note;
  status.hidden = !note;
  $('found').replaceChildren(foundList(finds, keep, (value) => toggle(value)));
  copy.disabled = !text;
  copy.textContent = 'Copy safe text';
  $('clear').hidden = !text;
  $<HTMLButtonElement>('hide-all').disabled = !kept;
  renderRestored();
}

/** A made-up reply to the sample, so restoring can be tried straight away. */
function sampleAnswer(): string {
  const label = (value: string) => Object.keys(vault).find((t) => vault[t].value === value) ?? value;
  return `Please send the Q3 invoice to ${label('Priya Sharma')} at ${label('priya@acme.com')} before Friday.`;
}

function renderRestored() {
  restoredText = restore(answer.value, vault, secrets.checked);
  $('restored').replaceChildren(...(answer.value ? restoredNodes(answer.value, vault, secrets.checked) : [el('span', { className: 'empty' }, 'Your real details reappear here.')]));
  copyRestored.disabled = !answer.value;
  copyRestored.textContent = 'Copy answer';
  $('clear-answer').hidden = !answer.value;
}

// ---- Tabs ----
const tabs = [$<HTMLButtonElement>('tab-hide'), $<HTMLButtonElement>('tab-restore')];
function show(tab: HTMLButtonElement) {
  for (const t of tabs) {
    const on = t === tab;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    $(t.getAttribute('aria-controls')!).hidden = !on;
  }
  if (tab === tabs[1] && input.value === SAMPLE && !answer.value) {
    answer.value = sampleAnswer();
    renderRestored();
  }
}
for (const tab of tabs) {
  tab.addEventListener('click', () => show(tab));
  tab.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const other = tabs[1 - tabs.indexOf(tab)];
    show(other);
    other.focus();
  });
}

async function write(text: string, button: HTMLButtonElement) {
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = 'Copied';
    return true;
  } catch {
    status.hidden = false;
    status.textContent = 'Copying was blocked. Select the text and copy it.';
    return false;
  }
}

input.addEventListener('input', () => {
  if (!input.value) extra.clear();
  render();
});
input.addEventListener('scroll', () => { backdrop.scrollTop = input.scrollTop; });
input.addEventListener('mousemove', (e) => {
  const hit = markAt(e.clientX, e.clientY);
  input.style.cursor = hit ? 'pointer' : '';
  for (const mark of backdrop.querySelectorAll('.mark')) mark.classList.toggle('hot', mark === hit);
});
input.addEventListener('mouseleave', () => {
  input.style.cursor = '';
  for (const mark of backdrop.querySelectorAll('.mark')) mark.classList.remove('hot');
});
let downAt: { x: number; y: number } | null = null;
let fromMark = false;
input.addEventListener('mousedown', (e) => {
  downAt = { x: e.clientX, y: e.clientY };
  fromMark = !!markAt(e.clientX, e.clientY);
});
input.addEventListener('mouseup', (e) => {
  if (!downAt) return;
  const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 4;
  downAt = null;
  if (moved) return;
  const value = markAt(e.clientX, e.clientY)?.textContent;
  if (!value) return;
  input.setSelectionRange(input.selectionStart, input.selectionStart);
  toggle(value, false);
});
// Clicking into the untouched sample selects it, so a paste replaces it.
input.addEventListener('focus', () => {
  if (fromMark || input.value !== SAMPLE) return;
  setTimeout(() => input.select());
});
// Pasting anywhere on the page starts from that text.
addEventListener('paste', (e) => {
  const target = e.target as HTMLElement;
  const text = e.clipboardData?.getData('text/plain');
  if (!text || target.closest('textarea, input') || $('view-hide').hidden) return;
  e.preventDefault();
  input.value = text;
  render();
});
answer.addEventListener('input', renderRestored);
secrets.addEventListener('change', renderRestored);
words.addEventListener('input', () => { localStorage.setItem('words', words.value); render(); });

safe.addEventListener('click', (e) => {
  const word = (e.target as HTMLElement).closest('.word')?.textContent;
  if (!word || getSelection()?.toString()) return;
  extra.add(word);
  keep.delete(word);
  render();
});

copy.addEventListener('click', async () => {
  if (model?.pending(input.value)) {
    copy.textContent = 'Checking';
    await model.done(); // never copy text the model has not finished reading
    render();
  }
  const early = model?.state === 'loading';
  sent = { ...vault };
  if (await write(safeText, copy)) {
    status.hidden = false;
    status.className = 'status ok';
    status.textContent = early
      ? 'Copied after the basic check only. Read it before you paste.'
      : 'Copied. Paste it into your AI, then restore the answer here.';
  }
});
copyRestored.addEventListener('click', () => write(restoredText, copyRestored));

$('hide-all').addEventListener('click', () => {
  keep.clear();
  render();
});

$('clear').addEventListener('click', () => {
  input.value = answer.value = '';
  keep.clear();
  extra.clear();
  sent = {};
  render();
  input.focus();
});
$('clear-answer').addEventListener('click', () => { answer.value = ''; renderRestored(); answer.focus(); });

const selection = () => input.value.slice(input.selectionStart, input.selectionEnd).trim();
document.addEventListener('selectionchange', () => {
  if (document.activeElement !== input) return;
  const chosen = selection();
  $('hide-selection').hidden = !chosen || chosen.length > 80 || chosen === input.value.trim();
});
$('hide-selection').addEventListener('click', () => {
  const chosen = selection();
  if (!chosen) return;
  extra.add(chosen);
  keep.delete(chosen);
  $('hide-selection').hidden = true;
  render();
});

input.value = SAMPLE;
render();
examples();
// Works offline after the first visit. Registered once the model has arrived, so it is fetched once.
let offline = false;
function keepOffline() {
  if (offline || model?.state === 'loading') return;
  offline = true;
  navigator.serviceWorker?.register('sw.js').catch(() => {});
}
model = startModel(() => { render(); keepOffline(); });
render();
keepOffline();
