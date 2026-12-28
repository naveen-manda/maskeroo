// The page's side of the model: start it, send it the latest text, hand back what it found.
import type { Find } from '../packages/core';

export type ModelState = 'loading' | 'ready' | 'off';

export function startModel(changed: () => void) {
  let state: ModelState = 'loading';
  let checked = ''; // the text `finds` belongs to
  let finds: Find[] = [];
  let sent: string | null = null; // the text the worker is reading
  let wanted = '';
  let timer = 0;
  let worker: Worker | null = null;
  const waiting: (() => void)[] = [];

  const settle = () => {
    if (state !== 'off' && (sent !== null || wanted !== checked)) return;
    waiting.splice(0).forEach((done) => done());
  };
  const off = () => {
    state = 'off';
    worker?.terminate();
    settle();
    changed();
  };
  // One request at a time; only the newest text is worth reading.
  const next = () => {
    if (state !== 'ready' || sent !== null || wanted === checked) return;
    sent = wanted;
    worker!.postMessage({ text: sent });
  };

  try {
    const base = new URL('./', location.href).href;
    const source = `self.BASE=${JSON.stringify(base)};importScripts(self.BASE+'model-worker.js');`;
    worker = new Worker(URL.createObjectURL(new Blob([source], { type: 'text/javascript' })));
    worker.onerror = off;
    worker.onmessage = ({ data }) => {
      if (data.ready) {
        state = 'ready';
        next();
        return changed();
      }
      if (data.failed) return off();
      const done = sent;
      sent = null;
      if (done !== null) {
        checked = done;
        finds = data.finds ?? [];
      }
      next();
      settle();
      changed();
    };
  } catch {
    state = 'off';
  }

  return {
    get state() { return state; },
    /** True while `text` is still being read. */
    pending: (text: string) => state === 'ready' && !!text && text !== checked,
    /** What was found in the last text read. */
    last: () => ({ text: checked, finds }),
    check(text: string) {
      wanted = text;
      clearTimeout(timer);
      if (!text) { checked = ''; finds = []; return; }
      timer = window.setTimeout(next, 150);
    },
    /** Resolves once the latest text has been read, or the model has stopped. */
    done: () => new Promise<void>((resolve) => {
      clearTimeout(timer);
      next();
      waiting.push(resolve);
      settle();
    }),
  };
}
