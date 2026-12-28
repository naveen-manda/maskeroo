import { Find, Vault, detect, hide, mentions, restore } from '../../packages/core';
import { count, el, foundList } from '../../packages/ui/ui';
import tokens from '../../packages/ui/tokens.css';
import ui from '../../packages/ui/ui.css';
import sans from '../../assets/fonts/geist.woff2';
import mono from '../../assets/fonts/geist-mono.woff2';

const PANEL_CSS = `
.panel {
  position: fixed; z-index: 2147483647; width: 360px; max-width: calc(100vw - 16px); overflow: auto;
  background: var(--bg); color: var(--text); border: 1px solid var(--line); border-radius: var(--r-panel);
  box-shadow: var(--float); padding: var(--s4); font: 400 14px/20px var(--sans); text-align: left;
  animation: in 120ms var(--ease);
}
@keyframes in { from { opacity: 0; transform: translateY(4px); } }
h2 { font: 600 14px/20px var(--sans); margin: 0 0 var(--s2); }
.actions { display: flex; gap: var(--s2); margin-top: var(--s4); }
.found li { grid-template-columns: 12px 96px minmax(0, 1fr) auto; gap: var(--s3); }
.answer {
  max-height: 240px; overflow: auto; padding: var(--s3); border: 1px solid var(--line); border-radius: var(--r-control);
  background: var(--surface); font: 400 13px/20px var(--mono); white-space: pre-wrap; overflow-wrap: anywhere;
}
.badge {
  position: fixed; z-index: 2147483646; display: flex; align-items: center; justify-content: center; gap: 6px;
  height: 32px; min-width: 32px; padding: 0 8px 0 6px; border: 1px solid rgba(24, 24, 27, 0.16);
  border-radius: var(--r-control); background: rgba(255, 255, 255, 0.94); color: #18181B;
  font: 500 12px/16px var(--sans); cursor: pointer;
}
.badge.on-dark {
  border-color: rgba(250, 250, 250, 0.16); background: rgba(24, 24, 27, 0.94); color: #FAFAFA;
}
.badge[hidden] { display: none !important; }
.badge .glyph { width: 22px; height: 20px; display: block; fill: currentColor; }
.badge .n { min-width: 1ch; font-variant-numeric: tabular-nums; color: var(--pii-secret-text); }
.badge.idle .n { display: none; }
.badge.ready .n, .badge.off .n { color: inherit; }
.badge.off .n { display: inline; opacity: 0.72; }
.badge:hover { opacity: 0.88; }
.badge:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
`;

const EDITABLE = 'textarea, [contenteditable="true"], [contenteditable=""], [contenteditable="plaintext-only"]';
const SEND = '[data-testid="send-button"], button[aria-label*="Send" i], button[aria-label*="Submit" i], button.send-button';
const ANSWERS: Record<string, string> = {
  'chatgpt.com': '[data-message-author-role="assistant"]',
  'chat.openai.com': '[data-message-author-role="assistant"]',
  'claude.ai': '.font-claude-response, .font-claude-message',
  'gemini.google.com': 'message-content',
  'copilot.microsoft.com': '[data-content="ai-message"], .ac-textBlock',
  'www.bing.com': '.ac-textBlock, [data-content="ai-message"]',
  'www.perplexity.ai': '.prose, [class*="answer"]',
  'perplexity.ai': '.prose, [class*="answer"]',
  'chat.deepseek.com': '.ds-markdown, .markdown-body',
  'grok.com': '[data-testid="message"], .message-bubble',
  'grok.x.ai': '[data-testid="message"], .message-bubble',
  'poe.com': '[class*="Message_botMessage"], .Markdown_markdownContainer',
  'www.meta.ai': '[data-testid="assistant-message"]',
  'meta.ai': '[data-testid="assistant-message"]',
  'chat.mistral.ai': '.prose, [data-message-author-role="assistant"]',
  'chat.qwen.ai': '.markdown-body, [data-role="assistant"]',
  'you.com': '[data-testid="youchat-answer"], .prose',
};
const NEW_CHAT = ['/', '/new', '/app', '/chat', '/c'];

let words: string[] = [];
let vault: Vault = {};
let ready = false;
let consented = false;
let enabled = false;
let asked = false;
let composer: HTMLElement | null = null;
let closePanel: (() => void) | null = null;
const allowed = new Set<string>(); // values the person chose to send as they are
const pageId = crypto.randomUUID();
let sentFromNewChat = false;
let key = currentKey();

function currentKey() {
  return `v:${location.host}${NEW_CHAT.includes(location.pathname) ? `:new:${pageId}` : location.pathname}`;
}

async function sync() {
  const next = currentKey();
  // A new chat gets its address after the first message. Carry the labels across.
  const carried = sentFromNewChat && key.endsWith(pageId) && next !== key ? vault : {};
  key = next;
  await chrome.runtime.sendMessage({ type: 'open' }); // wakes the background, which allows the read below
  const [session, local] = await Promise.all([chrome.storage.session.get(key), chrome.storage.local.get(['words', 'enabled', 'consented'])]);
  vault = { ...(session[key] as Vault | undefined), ...carried };
  words = (local.words as string[] | undefined) ?? [];
  consented = local.consented === true;
  enabled = consented && local.enabled !== false;
  if (Object.keys(carried).length) {
    sentFromNewChat = false;
    await chrome.storage.session.set({ [key]: vault });
  }
  ready = true;
}

// ---- The deeper check: the model, run by the background ----
const results = new Map<string, Find[]>(); // what it found, by exact text, for this page only
const running = new Map<string, Promise<Find[] | null>>();

/** What the model finds in `text`, or null if it could not run. */
function deeper(text: string): Promise<Find[] | null> {
  const known = results.get(text);
  if (known) return Promise.resolve(known);
  let job = running.get(text);
  if (job) return job;
  const late = new Promise<null>((resolve) => setTimeout(resolve, 8000 + text.length * 2, null));
  const answer = Promise.resolve()
    .then(() => chrome.runtime.sendMessage({ type: 'check', text }))
    .then((reply) => (reply as { finds?: Find[] } | null)?.finds ?? null);
  job = Promise.race([answer, late]).catch(() => null).then((finds) => {
    running.delete(text);
    if (finds) results.set(text, finds);
    if (results.size > 30) results.delete(results.keys().next().value!);
    return finds;
  });
  running.set(text, job);
  return job;
}

/** Every place in `text` where one of the found values appears again. */
const inside = (text: string, finds: Find[]) => finds.flatMap((f) => mentions(text, f.value, f.type));

const unallowed = (finds: Find[]) => finds.filter((f) => !allowed.has(f.value));
const allow = (finds: Find[]) => finds.forEach((f) => allowed.add(f.value));
const details = (finds: Find[]) => count(new Set(finds.map((f) => f.value)).size, 'private detail');

const editableFrom = (target: EventTarget | null) =>
  target instanceof Element ? (target.closest(EDITABLE) as HTMLElement | null) : null;

const textOf = (node: HTMLElement) => (node instanceof HTMLTextAreaElement ? node.value : node.innerText);
const squash = (s: string) => s.replace(/\s/g, '');

/** Types into the chat box so the site notices the change. Returns false if it did not take. */
function insert(box: HTMLElement, text: string, range: Range | [number, number] | null): boolean {
  box.focus();
  if (box instanceof HTMLTextAreaElement && Array.isArray(range)) box.setSelectionRange(...range);
  else if (range instanceof Range) {
    const selection = getSelection()!;
    selection.removeAllRanges();
    selection.addRange(range);
  }
  document.execCommand('insertText', false, text);
  return squash(textOf(box)).includes(squash(text));
}

function selectionIn(box: HTMLElement): Range | [number, number] | null {
  if (box instanceof HTMLTextAreaElement) return [box.selectionStart, box.selectionEnd];
  const selection = getSelection();
  return selection?.rangeCount ? selection.getRangeAt(0).cloneRange() : null;
}

const allOf = (box: HTMLElement): Range | [number, number] => {
  if (box instanceof HTMLTextAreaElement) return [0, box.value.length];
  const range = document.createRange();
  range.selectNodeContents(box);
  return range;
};

// Fonts are part of this script, so sites get no extension file they could probe for.
let fontsAdded = false;
function addFonts() {
  if (fontsAdded) return;
  fontsAdded = true;
  for (const [family, bytes] of [['Maskeroo Sans', sans], ['Maskeroo Mono', mono]] as const) {
    document.fonts.add(new FontFace(family, bytes, { weight: '100 900' }));
  }
}

interface Action { label: string; run: () => void }

/** A small panel above the chat box. Enter runs the first action, Escape cancels. */
function panel(box: HTMLElement, title: string, body: Node, actions: Action[], takeFocus = true, onClose?: () => void) {
  closePanel?.();
  addFonts();
  const host = document.createElement('maskeroo-panel');
  const root = host.attachShadow({ mode: 'closed' }); // the site cannot read what is inside

  const close = () => { host.remove(); closePanel = null; onClose?.(); if (takeFocus) box.focus(); };
  const buttons = actions.map((a, i) => el('button', {
    type: 'button', className: i === 0 ? 'btn primary' : 'btn',
    onclick: (e) => { if (e.isTrusted) { close(); a.run(); } },
  }, a.label));
  const heading = el('h2', { id: 'title' }, title);
  const card = el('div', { className: 'panel', tabIndex: -1 }, heading, body, el('div', { className: 'actions' }, ...buttons));
  card.setAttribute('role', 'alertdialog');
  card.setAttribute('aria-labelledby', 'title');
  card.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (!e.isTrusted) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'Enter' && !(e.composedPath()[0] instanceof HTMLButtonElement)) { e.preventDefault(); close(); actions[0]?.run(); }
  });
  root.append(el('style', {}, tokens + ui + PANEL_CSS), card);

  const r = box.getBoundingClientRect();
  card.style.left = `${Math.max(8, Math.min(r.left, innerWidth - 368))}px`;
  if (r.top > 220) {
    card.style.bottom = `${innerHeight - r.top + 8}px`;
    card.style.maxHeight = `${r.top - 16}px`;
  } else {
    card.style.top = `${r.bottom + 8}px`;
    card.style.maxHeight = `${innerHeight - r.bottom - 16}px`;
  }
  document.documentElement.append(host);
  closePanel = close;
  if (takeFocus) card.focus();
  return { heading, close, open: () => host.isConnected };
}

const message = (box: HTMLElement, title: string, text: string) =>
  panel(box, title, el('p', { className: 'notice error' }, text), [{ label: 'Close', run: () => {} }]);

const couldNotCheck = (box: HTMLElement, verb: 'paste' | 'send') =>
  message(box, `Not ${verb === 'paste' ? 'pasted' : 'sent'}`, `We couldn't check this text, so we didn't ${verb} it. Reload the page and try again.`);

function save() {
  return chrome.storage.session.set({ [key]: vault }).then(notify);
}

/** The found list with a Keep toggle on each row. The list can grow while it is open. */
function review(finds: Find[], keep: Set<string>) {
  const body = el('div');
  let list = finds;
  const draw = () => body.replaceChildren(foundList(list, keep, (value, event) => {
    if (!event.isTrusted) return;
    if (!keep.delete(value)) keep.add(value);
    draw();
    body.querySelector<HTMLElement>(`[data-value="${CSS.escape(value)}"]`)?.focus();
  }));
  draw();
  return { body, get finds() { return list; }, update(next: Find[]) { list = next; draw(); } };
}

/** Puts the safe version in, and remembers the labels first. */
function placeSafe(box: HTMLElement, text: string, finds: Find[], range: Range | [number, number] | null, keep: Set<string>) {
  const { safe } = hide(text, finds, vault, keep);
  keep.forEach((value) => allowed.add(value));
  save().catch(() => {});
  if (insert(box, safe, range)) { deeper(textOf(box).trim()); refreshGuide(); } // read now, so sending is not held
  else {
    navigator.clipboard.writeText(safe).then(
      () => message(box, 'Could not type into the chat box', 'The safe text is on your clipboard. Check the box, clear any private details and paste it.'),
      () => message(box, 'Could not type into the chat box', 'Remove the private details by hand before you send.'));
  }
}

function onText(e: Event, text: string) {
  const box = editableFrom(e.target);
  if (!enabled || !box || !text) return;
  const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  composer = box;
  let finds: Find[];
  try {
    if (!ready || !chrome.runtime?.id) throw new Error('not ready');
    finds = detect(text, words, results.get(text));
  } catch {
    stop();
    return couldNotCheck(box, 'paste');
  }
  if (!finds.length) {
    // Nothing the rules know. Let the site paste as usual, then let the model look.
    const before = textOf(box);
    setTimeout(() => afterPaste(box, text, textOf(box) === before), 50);
    return;
  }
  stop();
  const range = selectionIn(box);
  const keep = new Set<string>();
  const shown = review(finds, keep);
  const view = panel(box, `${details(finds)} found`, shown.body, [
    // Anything the model has not finished reading yet is checked again on send.
    { label: 'Hide and paste', run: () => placeSafe(box, text, shown.finds, range, keep) },
    { label: 'Paste as is', run: () => { allow(shown.finds); insert(box, text, range); } },
  ]);
  deeper(text).then((extra) => {
    if (!extra?.length || !view.open()) return;
    shown.update(detect(text, words, extra));
    view.heading.textContent = `${details(shown.finds)} found`;
  });
}

/** Only the model saw something here, after the text was already in the box. */
async function afterPaste(box: HTMLElement, text: string, elsewhere: boolean) {
  const started = performance.now();
  const extra = await deeper(text);
  if (!extra || closePanel || !box.isConnected) return; // if it could not run, send says so
  const finds = unallowed(detect(text, words, extra));
  if (!finds.length) return;
  if (elsewhere) {
    // Some sites turn a long paste into an attached file, which cannot be edited here.
    message(box, `${details(finds)} in what you pasted`, 'Your paste did not go into the box, so Maskeroo cannot change it. Remove the attached file, then paste again to hide the details.');
    return;
  }
  const keep = new Set<string>();
  const shown = review(finds, keep);
  panel(box, `${details(finds)} in what you pasted`, shown.body, [
    {
      label: 'Hide details', run: () => {
        const now = textOf(box);
        placeSafe(box, now, detect(now, words, inside(now, shown.finds)), allOf(box), keep);
      },
    },
    { label: 'Leave as is', run: () => allow(shown.finds) },
  ], performance.now() - started < 1000); // do not take the keyboard from someone who has moved on
}

let holding: (() => void) | null = null; // cancels the message being held

/** Typed text is checked again on send. */
function onSend(e: Event, box: HTMLElement) {
  if (!enabled) return;
  const text = textOf(box).trim();
  if (!text) return;
  const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (holding) return stop();
  const read = results.get(text); // already read by the model
  let finds: Find[];
  try {
    if (!ready || !chrome.runtime?.id) throw new Error('not ready');
    finds = unallowed(detect(text, words, read));
  } catch {
    stop();
    return couldNotCheck(box, 'send');
  }
  if (finds.length) {
    stop();
    const view = askBeforeSend(box, text, finds);
    if (!read) deeper(text).then((extra) => {
      if (!extra?.length || !view.panel.open()) return;
      view.shown.update(unallowed(detect(text, words, extra)));
      view.panel.heading.textContent = `${details(view.shown.finds)} in your message`;
    });
    return;
  }
  if (read) {
    if (key.endsWith(pageId)) sentFromNewChat = true;
    return;
  }
  stop();
  checkThenSend(box, text);
}

function askBeforeSend(box: HTMLElement, text: string, finds: Find[]) {
  const keep = new Set<string>();
  const shown = review(finds, keep);
  const view = panel(box, `${details(finds)} in your message`, shown.body, [
    { label: 'Hide details', run: () => placeSafe(box, text, shown.finds, allOf(box), keep) },
    { label: 'Send as is', run: () => { allow(shown.finds); press(box); } },
  ]);
  return { shown, panel: view };
}

/** Holds the message until the model has read it. */
async function checkThenSend(box: HTMLElement, text: string) {
  let cancelled = false;
  let waiting = null as ReturnType<typeof panel> | null;
  holding = () => { cancelled = true; holding = null; };
  const show = setTimeout(() => {
    waiting = panel(box, 'Checking before it is sent', el('p', { className: 'notice' }, 'Your message goes when this finishes.'),
      [{ label: 'Cancel', run: () => holding?.() }], false);
  }, 600);
  const extra = await deeper(text);
  clearTimeout(show);
  if (waiting?.open()) waiting.close();
  if (cancelled) return;
  holding = null;
  if (textOf(box).trim() !== text) return; // edited while we read it: they send again
  if (!extra) {
    results.set(text, []); // say so once, then let them decide
    message(box, 'Not sent', 'The deeper check did not run. Send again to send it after the basic check only.');
    return;
  }
  const finds = unallowed(detect(text, words, extra));
  if (finds.length) askBeforeSend(box, text, finds);
  else press(box);
}

function press(box: HTMLElement) {
  const button = document.querySelector<HTMLElement>(SEND);
  if (button) button.click();
  else message(box, 'Checked', 'Press Enter again to send.');
}

addEventListener('paste', (e) => onText(e, e.clipboardData?.getData('text/plain') ?? ''), true);
addEventListener('drop', (e) => onText(e, e.dataTransfer?.getData('text/plain') ?? ''), true);
addEventListener('focusin', (e) => {
  const box = editableFrom(e.target);
  if (!box) return;
  composer = box;
  refreshGuide();
  if (chrome.runtime?.id) chrome.runtime.sendMessage({ type: 'warm' }).catch(() => {}); // have the model ready
}, true);
// Read typed text as it changes. Rules update the badge at once; the model and the alert wait for a pause.
let typing = 0;
addEventListener('input', (e) => {
  const box = editableFrom(e.target);
  if (!box) return;
  composer = box;
  refreshGuide();
  if (!enabled) return;
  clearTimeout(typing);
  typing = window.setTimeout(() => watchTyping(box), 450);
}, true);
addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
  const box = editableFrom(e.target);
  if (box) onSend(e, box);
}, true);
addEventListener('click', (e) => {
  if (!(e.target instanceof Element) || !e.target.closest(SEND)) return;
  const box = composer?.isConnected ? composer : document.querySelector<HTMLElement>(EDITABLE);
  if (box) onSend(e, box);
}, true);

// Side panel: hand over the labels and the latest answer.
function latestAnswer() {
  if (!consented) return '';
  const nodes = document.querySelectorAll<HTMLElement>(ANSWERS[location.host] ?? 'x-none');
  return nodes[nodes.length - 1]?.innerText ?? '';
}
function notify() {
  chrome.runtime.sendMessage({ type: 'changed' }).catch(() => {}); // side panel may be closed
}
chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (msg?.type === 'get') reply({ vault, answer: latestAnswer() });
});

let timer = 0;
let lastAnswer = '';
new MutationObserver(() => {
  clearTimeout(timer);
  timer = window.setTimeout(() => {
    if (!chrome.runtime?.id) return;
    if (currentKey() !== key) sync().then(notify);
    const answer = latestAnswer();
    if (answer !== lastAnswer) { lastAnswer = answer; notify(); }
    refreshGuide();
  }, 300);
}).observe(document, { subtree: true, childList: true, characterData: true });
addEventListener('scroll', refreshGuide, true);
addEventListener('resize', refreshGuide);

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if (changes.words) words = (changes.words.newValue as string[]) ?? [];
  if (changes.consented) consented = changes.consented.newValue === true;
  if (changes.enabled || changes.consented) {
    chrome.storage.local.get(['enabled', 'consented']).then((local) => {
      consented = local.consented === true;
      enabled = consented && local.enabled !== false;
      if (!enabled) closePanel?.();
      refreshGuide();
    });
  }
});
// Until this succeeds, pastes and sends are held, so keep trying.
function start() {
  sync().then(refreshGuide).catch(() => setTimeout(() => chrome.runtime?.id && start(), 500));
}
start();

// ---- Quiet guide on the chat box, so a missed paste is still visible ----
let badgeHost: HTMLElement | null = null;
let badgeButton: HTMLButtonElement | null = null;
let badgeCount: HTMLElement | null = null;

function findComposer() {
  if (composer?.isConnected && composer.getClientRects().length) return composer;
  const boxes = [...document.querySelectorAll<HTMLElement>(EDITABLE)].filter((box) => {
    const r = box.getBoundingClientRect();
    return r.width > 80 && r.height > 16 && r.bottom > 0 && r.top < innerHeight;
  });
  return boxes.sort((a, b) => a.getBoundingClientRect().bottom - b.getBoundingClientRect().bottom).at(-1) ?? null;
}

function darkSurface(node: HTMLElement) {
  let current: HTMLElement | null = node;
  while (current) {
    const m = getComputedStyle(current).backgroundColor.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (m && (m[4] === undefined || Number(m[4]) > 0.4)) {
      return (Number(m[1]) * 299 + Number(m[2]) * 587 + Number(m[3]) * 114) / 1000 < 140;
    }
    current = current.parentElement;
  }
  return matchMedia('(prefers-color-scheme: dark)').matches;
}

function placeBadge() {
  if (!badgeButton) return;
  const w = badgeButton.offsetWidth || 32;
  const h = badgeButton.offsetHeight || 32;
  badgeButton.style.left = `${Math.max(8, innerWidth - w - 16)}px`;
  badgeButton.style.top = `${Math.max(8, Math.min(76, innerHeight - h - 8))}px`;
}

function draftFinds(box: HTMLElement) {
  if (!enabled || !ready) return [] as Find[];
  const text = textOf(box).trim();
  if (!text) return [] as Find[];
  try {
    return unallowed(detect(text, words, results.get(text)));
  } catch {
    return [];
  }
}

const findSig = (finds: Find[]) => [...new Set(finds.map((f) => f.value))].sort().join('\n');

let liveView: ReturnType<typeof panel> | null = null;
let liveReview: ReturnType<typeof review> | null = null;
let dismissed = '';

/** After a typing pause, list what was found without taking the keyboard. */
function watchTyping(box: HTMLElement) {
  if (!enabled || !box.isConnected || holding || !chrome.runtime?.id) return;
  const text = textOf(box).trim();
  const show = () => {
    if (!enabled || holding || !box.isConnected) return;
    const finds = draftFinds(box);
    const sig = findSig(finds);
    refreshGuide();
    if (!sig) {
      if (liveView?.open()) liveView.close();
      liveView = null;
      liveReview = null;
      return;
    }
    if (sig === dismissed) return;
    if (closePanel && !liveView?.open()) return;
    if (liveView?.open() && liveReview) {
      liveReview.update(finds);
      liveView.heading.textContent = `${details(finds)} in this message`;
      return;
    }
    const keep = new Set<string>();
    liveReview = review(finds, keep);
    liveView = panel(box, `${details(finds)} in this message`, liveReview.body, [
      { label: 'Hide details', run: () => {
        const now = textOf(box);
        placeSafe(box, now, unallowed(detect(now, words, results.get(now.trim()))), allOf(box), keep);
      } },
      { label: 'Leave as is', run: () => { dismissed = sig; allow(liveReview?.finds ?? finds); } },
    ], false, () => {
      if (liveView) dismissed = findSig(draftFinds(box)) || sig;
      liveView = null;
      liveReview = null;
    });
  };
  show();
  if (text) deeper(text).then(show);
}

function ensureBadge() {
  if (badgeHost) return;
  addFonts();
  badgeHost = document.createElement('maskeroo-badge');
  const root = badgeHost.attachShadow({ mode: 'closed' });
  badgeCount = el('span', { className: 'n' });
  const mark = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  mark.setAttribute('class', 'glyph');
  mark.setAttribute('viewBox', '0 0 96 90');
  mark.setAttribute('aria-hidden', 'true');
  const markPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  markPath.setAttribute('d', 'M0 0h19v7H7v76h12v7H0V0zm77 0h19v90H77v-7h12V7H77V0zM21 19h14l13.5 31L62 19h14v52H65V40.5L52.2 68.5h-7.4L32 40.5V71H21V19z');
  mark.append(markPath);
  badgeButton = el('button', {
    type: 'button', className: 'badge idle',
    onclick: (e) => { if (e.isTrusted) openGuide(); },
  }, mark, badgeCount);
  badgeButton.setAttribute('aria-label', 'Maskeroo is watching this chat');
  root.append(el('style', {}, tokens + ui + PANEL_CSS), badgeButton);
  document.documentElement.append(badgeHost);
}

function refreshGuide() {
  if (!chrome.runtime?.id) return;
  ensureBadge();
  const box = findComposer();
  if (!box || !badgeButton || !badgeCount) {
    if (badgeButton) badgeButton.hidden = true;
    return;
  }
  composer = box;
  const finds = draftFinds(box);
  const n = new Set(finds.map((f) => f.value)).size;
  const readyAnswer = enabled && !n && restoredAnswer();
  badgeButton.hidden = false;
  badgeButton.classList.toggle('idle', enabled && n === 0 && !readyAnswer);
  badgeButton.classList.toggle('ready', Boolean(readyAnswer));
  badgeButton.classList.toggle('off', !enabled);
  badgeButton.classList.toggle('on-dark', darkSurface(document.body));
  badgeCount.textContent = !consented ? '' : !enabled ? 'Off' : n ? String(n) : (readyAnswer ? 'Restore' : '');
  badgeButton.setAttribute('aria-label', !consented ? 'Maskeroo needs permission to check this chat' : !enabled ? 'Maskeroo is off' : n ? `${details(finds)} in this message` : readyAnswer ? 'Restore the AI answer' : 'Maskeroo is watching this chat');
  placeBadge();
  if (!consented && !asked) {
    asked = true;
    askConsent(box);
  }
}

function askConsent(box: HTMLElement) {
  panel(box, 'Check this chat on this device', el('p', { className: 'notice' }, 'Maskeroo reads the text you paste or type, and the latest AI answer, so it can hide private details and restore them here. That text stays in this browser. It is not sent to Maskeroo.'), [
    { label: 'Start checking', run: () => chrome.storage.local.set({ consented: true, enabled: true }) },
    { label: 'Not now', run: () => {} },
  ], false);
}

function restoredAnswer() {
  const answer = latestAnswer();
  if (!answer || !Object.keys(vault).length) return '';
  const restored = restore(answer, vault, false);
  return restored !== answer ? restored : '';
}

function openRestore(box: HTMLElement) {
  const restored = restoredAnswer();
  if (!restored) return;
  panel(box, 'Answer with your details', el('div', { className: 'answer' }, restored), [
    { label: 'Copy answer', run: () => { navigator.clipboard.writeText(restored).catch(() => {}); } },
    { label: 'Close', run: () => {} },
  ]);
}

function openGuide() {
  const box = findComposer();
  if (!box) return;
  if (!consented) {
    askConsent(box);
    return;
  }
  if (!enabled) {
    panel(box, 'Maskeroo is off', el('p', { className: 'notice' }, 'Paste, typing, and send are not checked. Turn it back on here or in the side panel.'), [
      { label: 'Turn on', run: () => chrome.storage.local.set({ enabled: true }) },
      { label: 'Close', run: () => {} },
    ]);
    return;
  }
  const text = textOf(box).trim();
  const finds = draftFinds(box);
  if (!finds.length && restoredAnswer()) {
    openRestore(box);
    return;
  }
  if (!text) {
    panel(box, 'Maskeroo is on', el('p', { className: 'notice' }, 'Paste or type as usual. Private details are listed here as they appear.'), [
      { label: 'Turn off', run: () => chrome.storage.local.set({ enabled: false }) },
      { label: 'Close', run: () => {} },
    ]);
    return;
  }
  if (!finds.length) {
    panel(box, 'Nothing private found yet', el('p', { className: 'notice' }, 'This message can be sent. Maskeroo checks again as you type, paste, or send.'), [{ label: 'Close', run: () => {} }]);
    return;
  }
  const keep = new Set<string>();
  const shown = review(finds, keep);
  panel(box, `${details(finds)} in this message`, shown.body, [
    { label: 'Hide details', run: () => placeSafe(box, textOf(box), detect(textOf(box), words, results.get(textOf(box).trim())), allOf(box), keep) },
    { label: 'Leave as is', run: () => allow(shown.finds) },
  ]);
}
