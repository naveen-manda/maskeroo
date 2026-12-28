import { Vault, restore } from '../../packages/core';
import { el, foundList } from '../../packages/ui/ui';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const answer = $<HTMLTextAreaElement>('answer');
const words = $<HTMLTextAreaElement>('words');
const secrets = $<HTMLInputElement>('secrets');
const copy = $<HTMLButtonElement>('copy');
const enabled = $<HTMLInputElement>('enabled');
const consent = $('consent');
const start = $<HTMLButtonElement>('start');

let vault: Vault = {};
let pageAnswer = '';
let restored = '';
let supported = false;

function render() {
  const source = answer.value || pageAnswer;
  restored = restore(source, vault, secrets.checked);
  const empty = supported ? 'The latest AI answer appears here.' : 'Open a supported AI chat. If it is already open, reload it.';
  $('restored').replaceChildren(restored || el('span', { className: 'empty' }, empty));
  copy.disabled = !restored;
  const finds = Object.values(vault).map((e) => ({ ...e, start: 0, end: 0 }));
  $('hidden').replaceChildren(finds.length ? foundList(finds, new Set()) : el('p', { className: 'notice' }, 'Nothing hidden yet.'));
}

async function refresh() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  try {
    const data = await chrome.tabs.sendMessage(tab.id!, { type: 'get' });
    ({ vault, answer: pageAnswer } = data);
    supported = true;
  } catch {
    vault = {};
    pageAnswer = '';
    supported = false;
  }
  copy.textContent = 'Copy answer';
  render();
}

answer.addEventListener('input', render);
secrets.addEventListener('change', render);
copy.addEventListener('click', () => navigator.clipboard.writeText(restored).then(() => { copy.textContent = 'Copied'; }));
words.addEventListener('input', () => {
  chrome.storage.local.set({ words: words.value.split('\n').map((w) => w.trim()).filter(Boolean) });
});

function showConsent(consented: boolean) {
  consent.hidden = consented;
  enabled.parentElement!.hidden = !consented;
}
chrome.storage.local.get(['words', 'enabled', 'consented']).then((s) => {
  words.value = ((s.words as string[]) ?? []).join('\n');
  const consented = s.consented === true;
  showConsent(consented);
  enabled.checked = consented && s.enabled !== false;
});
start.addEventListener('click', () => {
  chrome.storage.local.set({ consented: true, enabled: true }).then(() => {
    showConsent(true);
    enabled.checked = true;
  });
});
enabled.addEventListener('change', () => { chrome.storage.local.set({ enabled: enabled.checked }); });
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || !changes.consented) return;
  const consented = changes.consented.newValue === true;
  showConsent(consented);
  if (consented) enabled.checked = true;
});
chrome.runtime.onMessage.addListener((msg) => { if (msg?.type === 'changed') refresh(); });
chrome.tabs.onActivated.addListener(refresh);
chrome.tabs.onUpdated.addListener((_id, change) => { if (change.status === 'complete') refresh(); });
refresh();
