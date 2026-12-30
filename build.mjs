import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { deflateSync, gzipSync, crc32 } from 'node:zlib';

rmSync('dist', { recursive: true, force: true });

// Third-party files copied into the repo. The build stops if a single byte differs.
const RUNTIME = 'packages/model/vendor';
const PINNED = {
  [`${RUNTIME}/ort.wasm.bundle.min.mjs`]: '51bd7168175767324ab0acfcfc4ca94a096a3826e3ebac9ccc4f195eb865f8dd',
  [`${RUNTIME}/ort-wasm-simd-threaded.wasm`]: '4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d',
  'assets/model/model_q4e.onnx': '576a030d803517d21423a2dc97d7a83fcb68563eec768ee7fbb0d95da91def40',
  'assets/model/tokenizer.json': '547c77a3f8f9ef1373006affb044bc8d487868a11e3cd199e72e6ba2266969fa',
  'assets/model/config.json': 'bad7b048fa9ff467cd99e3e0fe12fa490d266ff28d0f02458febcec3a11642ff',
};
const pinned = Object.fromEntries(Object.entries(PINNED).map(([file, sha]) => {
  const bytes = readFileSync(file);
  if (createHash('sha256').update(bytes).digest('hex') !== sha) throw new Error(`${file} is not the file we checked`);
  return [file.split('/').pop(), bytes];
}));

// The model travels as a script, gzipped, so neither the page nor the extension has to open a connection.
const pack = (name) => gzipSync(pinned[name], { level: 9 }).toString('base64');
const weights = `self.MASKEROO_WEIGHTS=${JSON.stringify({
  wasm: pack('ort-wasm-simd-threaded.wasm'),
  model: pack('model_q4e.onnx'),
  tokenizer: pack('tokenizer.json'),
  tags: JSON.parse(pinned['config.json']).tags,
})};\n`;
const weightsVersion = createHash('sha256').update(weights).update(pinned['ort.wasm.bundle.min.mjs']).digest('hex').slice(0, 12);

async function model(dir) {
  mkdirSync(`${dir}/model`, { recursive: true });
  await build({
    entryPoints: [`${RUNTIME}/ort.wasm.bundle.min.mjs`], outfile: `${dir}/model/ort.js`, bundle: true, format: 'iife', globalName: 'ort',
    target: 'chrome116', minify: true, legalComments: 'inline', logLevel: 'error', external: ['module', 'node:*'],
    // Only used to work out file addresses that are never requested.
    define: { 'import.meta.url': '"https://maskeroo.invalid/ort.js"' },
  });
  writeFileSync(`${dir}/model/weights.js`, weights);
  cpSync(`${RUNTIME}/LICENSE`, `${dir}/model/LICENSE-runtime.txt`);
  cpSync('assets/model/LICENSE', `${dir}/model/LICENSE-model.txt`);
  cpSync('assets/model/NOTICE', `${dir}/model/NOTICE-model.txt`);
}

const FONTS = { geist: 'Geist', 'geist-mono': 'Geist Mono' };
const fontFaces = Object.entries(FONTS).map(([file, family]) =>
  `@font-face{font-family:'${family}';font-weight:100 900;font-display:swap;src:url(fonts/${file}.woff2) format('woff2')}`).join('\n');

// Heavy filled [M], matching the product mark. Brackets are taller than the M.
const MARK_PATH = 'M0 0h19v7H7v76h12v7H0V0zm77 0h19v90H77v-7h12V7H77V0zM21 19h14l13.5 31L62 19h14v52H65V40.5L52.2 68.5h-7.4L32 40.5V71H21V19z';
const MARK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 90" role="img" aria-label="[M]"><path fill="#000" d="${MARK_PATH}"/></svg>\n`;
const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" role="img" aria-label="[M]"><rect width="96" height="96" fill="#fff"/><g transform="translate(8 11.25) scale(0.8333)"><path fill="#000" d="${MARK_PATH}"/></g></svg>\n`;

function inRect(x, y, rx, ry, rw, rh) {
  return x >= rx && x <= rx + rw && y >= ry && y <= ry + rh;
}
function inPoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / ((yj - yi) || 1e-9) + xi) inside = !inside;
  }
  return inside;
}
const MARK_M = [
  [21, 19], [35, 19], [48.5, 50], [62, 19], [76, 19],
  [76, 71], [65, 71], [65, 40.5], [52.2, 68.5], [44.8, 68.5], [32, 40.5], [32, 71], [21, 71],
];
function markInk(x, y) {
  if (inRect(x, y, 0, 0, 19, 7) || inRect(x, y, 0, 0, 7, 90) || inRect(x, y, 0, 83, 19, 7)) return true;
  if (inRect(x, y, 77, 0, 19, 7) || inRect(x, y, 89, 0, 7, 90) || inRect(x, y, 77, 83, 19, 7)) return true;
  return inPoly(x, y, MARK_M);
}

function icon(size) {
  const ss = 4;
  const pad = size * 0.1;
  const mw = size - pad * 2, mh = mw * 90 / 96;
  const ox = pad, oy = (size - mh) / 2;
  const rows = [];
  for (let y = 0; y < size; y++) {
    const row = Buffer.alloc(1 + size * 4);
    for (let x = 0; x < size; x++) {
      let a = 0;
      for (let oy2 = 0; oy2 < ss; oy2++) for (let ox2 = 0; ox2 < ss; ox2++) {
        const px = ((x + (ox2 + 0.5) / ss) - ox) / mw * 96;
        const py = ((y + (oy2 + 0.5) / ss) - oy) / mh * 90;
        if (px >= 0 && py >= 0 && px <= 96 && py <= 90 && markInk(px, py)) a++;
      }
      a /= ss * ss;
      const v = Math.round(255 - 255 * a);
      row.set([v, v, v, 255], 1 + x * 4);
    }
    rows.push(row);
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body) >>> 0, body.length + 4);
    return out;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.concat(rows))), chunk('IEND', Buffer.alloc(0))]);
}

function assets(dir, styles, sizes) {
  mkdirSync(`${dir}/fonts`, { recursive: true });
  cpSync('assets/fonts/LICENSE.txt', `${dir}/fonts/LICENSE.txt`);
  for (const file of Object.keys(FONTS)) cpSync(`assets/fonts/${file}.woff2`, `${dir}/fonts/${file}.woff2`);
  const css = ['packages/ui/tokens.css', 'packages/ui/ui.css', styles].map((f) => readFileSync(f, 'utf8'));
  writeFileSync(`${dir}/styles.css`, [fontFaces, ...css].join('\n'));
  for (const size of sizes) writeFileSync(`${dir}/icon-${size}.png`, icon(size));
  writeFileSync(`${dir}/icon.svg`, ICON_SVG);
  writeFileSync(`${dir}/mark.svg`, MARK_SVG);
}

const common = { bundle: true, target: 'chrome116', charset: 'utf8', loader: { '.css': 'text', '.woff2': 'binary' }, logLevel: 'warning' };

await build({ ...common, entryPoints: ['web/main.ts', 'web/model-worker.ts'], outdir: 'dist/web', format: 'iife', target: 'es2022' });
assets('dist/web', 'web/site.css', [48, 192, 512]);
for (const f of ['index.html', 'privacy.html', 'terms.html', 'licenses.html', 'manifest.webmanifest', 'robots.txt', 'sitemap.xml', '_headers', '_redirects']) cpSync(`web/${f}`, `dist/web/${f}`);
cpSync('web/vids', 'dist/web/vids', { recursive: true });
writeFileSync('dist/web/sw.js', readFileSync('web/sw.js', 'utf8').replace('MODEL_VERSION', weightsVersion));
await model('dist/web');

await build({
  ...common,
  entryPoints: ['extension/src/content.ts', 'extension/src/background.ts', 'extension/src/sidepanel.ts'],
  outdir: 'dist/extension',
  format: 'iife',
});
assets('dist/extension', 'extension/sidepanel.css', [16, 48, 128]);
for (const f of ['manifest.json', 'sidepanel.html']) cpSync(`extension/${f}`, `dist/extension/${f}`);
await model('dist/extension');

// The engine and the model runner on their own, for the tests.
await build({ ...common, entryPoints: ['packages/core/index.ts'], outfile: 'dist/test/core.mjs', format: 'esm' });
await build({ ...common, entryPoints: ['packages/model/engine.ts'], outfile: 'dist/test/model.mjs', format: 'esm' });
await build({ ...common, entryPoints: ['extension/src/chat.ts'], outfile: 'dist/test/chat.mjs', format: 'esm' });

console.log('Built dist/web and dist/extension');
