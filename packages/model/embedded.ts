// Starts the model from data shipped as a script, so nothing has to open a connection.
import { Model, Runtime, createModel } from './engine';

export type { Model } from './engine';

// ort.js and weights.js define these before this runs.
declare const ort: Runtime & { env: { logLevel: string; wasm: { numThreads: number; wasmBinary: Uint8Array } } };
declare global {
  var MASKEROO_WEIGHTS: { wasm: string; model: string; tokenizer: string; tags: string[] } | null;
}

/** Base64 of gzip, back to bytes. */
async function unpack(packed: string): Promise<Uint8Array> {
  const raw = atob(packed);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function loadModel(): Promise<Model> {
  const weights = globalThis.MASKEROO_WEIGHTS!;
  ort.env.logLevel = 'error';
  ort.env.wasm.numThreads = 1; // no helper workers
  ort.env.wasm.wasmBinary = await unpack(weights.wasm);
  const model = await createModel(ort, {
    model: await unpack(weights.model),
    tokenizer: JSON.parse(new TextDecoder().decode(await unpack(weights.tokenizer))),
    tags: weights.tags,
  });
  globalThis.MASKEROO_WEIGHTS = null; // free the packed copy
  return model;
}
