// Runs the model off the main thread. Started from a blob URL, so the page's security rule applies here too.
import { loadModel } from '../packages/model/embedded';

declare const self: {
  BASE: string;
  onmessage: (event: { data: { text: string } }) => void;
  postMessage(message: unknown): void;
};
declare function importScripts(...urls: string[]): void;

const model = (async () => {
  importScripts(`${self.BASE}model/ort.js`, `${self.BASE}model/weights.js`);
  return loadModel();
})();

model.then(() => self.postMessage({ ready: true }), () => self.postMessage({ failed: true }));

self.onmessage = async ({ data }) => {
  try {
    self.postMessage({ finds: await (await model).find(data.text) });
  } catch {
    self.postMessage({ error: true });
  }
};
