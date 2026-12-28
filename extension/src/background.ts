// Content scripts may read this session's labels, and the side panel opens from the toolbar button.
// The model runs here, so the sites never touch it.
import { Model, loadModel } from '../../packages/model/embedded';

declare function importScripts(...urls: string[]): void;
importScripts('model/ort.js', 'model/weights.js');

// This script restarts whenever Chrome wakes it, so this runs again each time.
const unlocked = chrome.storage.session.setAccessLevel({ accessLevel: 'TRUSTED_AND_UNTRUSTED_CONTEXTS' });

let model: Promise<Model> | undefined;
const ready = () => (model ??= loadModel().catch((error) => { model = undefined; throw error; }));

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (msg?.type === 'open') unlocked.then(() => reply(true));
  else if (msg?.type === 'warm') { ready().catch(() => {}); return; }
  else if (msg?.type === 'check') ready().then((m) => m.find(msg.text)).then((finds) => reply({ finds }), () => reply(null));
  else return;
  return true; // the reply comes later
});
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
