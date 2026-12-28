// Runs the model on this device. Long text is read in overlapping windows.
import type { Find } from '../core';
import { Span, toFinds } from './filter';
import { TokenizerFile, createTokenizer } from './tokenizer';

export { toFinds } from './filter';

/** The parts of onnxruntime-web used here. */
export interface Runtime {
  InferenceSession: { create(model: Uint8Array, options: object): Promise<Session> };
  Tensor: new (type: 'int64', data: BigInt64Array, dims: number[]) => unknown;
}
interface Session { run(feeds: Record<string, unknown>): Promise<{ logits: { data: Float32Array } }> }

export interface Model {
  find(text: string): Promise<Find[]>;
  /** Everything the model tagged, before filtering. */
  tag(text: string): Promise<Span[]>;
}

const BOS = 0n, EOS = 2n;
const BODY = 254; // 256 with the start and end marks
const STEP = BODY - 64;

export async function createModel(ort: Runtime, files: { model: Uint8Array; tokenizer: TokenizerFile; tags: string[] }): Promise<Model> {
  const session = await ort.InferenceSession.create(files.model, { executionProviders: ['wasm'] });
  const tokenizer = createTokenizer(files.tokenizer);
  const { tags } = files;
  // Unchanged windows are not read again, so editing the end of a long text stays quick.
  const seen = new Map<string, number[]>();

  /** The best tag for each token in one window. */
  async function read(tokens: number[]): Promise<number[]> {
    const key = tokens.join();
    const known = seen.get(key);
    if (known) return known;
    const length = tokens.length + 2;
    const ids = BigInt64Array.from([BOS, ...tokens.map(BigInt), EOS]);
    const { logits } = await session.run({
      input_ids: new ort.Tensor('int64', ids, [1, length]),
      attention_mask: new ort.Tensor('int64', new BigInt64Array(length).fill(1n), [1, length]),
    });
    const out = tokens.map((_, i) => {
      const row = (i + 1) * tags.length;
      let best = 0;
      for (let t = 1; t < tags.length; t++) if (logits.data[row + t] > logits.data[row + best]) best = t;
      return best;
    });
    seen.set(key, out);
    if (seen.size > 200) seen.delete(seen.keys().next().value!);
    return out;
  }

  async function tag(text: string): Promise<Span[]> {
    const tokens = tokenizer.encode(text);
    const spans: Span[] = [];
    for (let from = 0; from < tokens.length; from += STEP) {
      const window = tokens.slice(from, from + BODY);
      const best = await read(window.map((t) => t.id));
      let current: Span | null = null;
      window.forEach((token, i) => {
        const name = tags[best[i]];
        if (name === 'O' || token.start === token.end) { current = null; return; }
        const kind = name.slice(2);
        if (current && name[0] === 'I' && current.kind === kind) current.end = token.end;
        else spans.push(current = { start: token.start, end: token.end, kind });
      });
      if (from + BODY >= tokens.length) break;
    }
    return spans;
  }

  // The runtime takes one run at a time.
  let queue: Promise<unknown> = Promise.resolve();
  const oneAtATime = <T>(job: () => Promise<T>): Promise<T> => {
    const next = queue.then(job, job);
    queue = next.catch(() => {});
    return next;
  };

  return {
    tag: (text) => oneAtATime(() => tag(text)),
    find: (text) => oneAtATime(async () => toFinds(text, await tag(text))),
  };
}
