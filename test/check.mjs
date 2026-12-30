import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { detect, hide, restore } from '../dist/test/core.mjs';
import { answerSelectors, conversationId, shouldCarryVault, vaultKey } from '../dist/test/chat.mjs';

const safe = (text, words) => hide(text, detect(text, words), {}).safe;

/** Each case: the text, then every value that must not survive. */
function hides(cases) {
  for (const [text, ...values] of cases) {
    const out = safe(text);
    for (const value of values) assert.ok(!out.includes(value), `"${value}" is still visible in: ${out}`);
  }
}

test('names, on their own and in sentences', () => {
  hides([
    ['Naveen', 'Naveen'], ['naveen', 'naveen'], ['NAVEEN', 'NAVEEN'], ['Naveen Kumar', 'Naveen', 'Kumar'],
    ['priya sharma', 'priya', 'sharma'], ['Thulani Mbeki', 'Thulani', 'Mbeki'], ['Zorawar', 'Zorawar'],
    ['I met Sarah and Michael yesterday', 'Sarah', 'Michael'],
    ['Ask Naveen to call me', 'Naveen'],
    ['my name is naveen', 'naveen'],
    ['meeting with Zorblat Quenvik tomorrow', 'Zorblat', 'Quenvik'],
    ['Will Smith approved it', 'Will Smith'],
    ['Please send it to Mark.', 'Mark'],
    ['Dr. Okafor will see you', 'Okafor'],
    ['Name: li na', 'li na'],
    ['R. K. Narayan wrote this', 'Narayan'],
    ['Thanks,\nWei Zhang', 'Wei', 'Zhang'],
    ["Fatima's report is ready", 'Fatima'],
    ['Mohammed Al Farsi called', 'Mohammed', 'Farsi'],
    ['José García and Björn Andersson', 'José', 'García', 'Björn'],
    ['Haruto Tanaka joined, Tanaka leads', 'Haruto', 'Tanaka'],
    ['mail from priya.sharma@acme.com: Priya agreed', 'Priya'],
  ]);
});

test('contact details and addresses', () => {
  hides([
    ['mail priya@acme.co.in now', 'priya@acme.co.in'], ['john.doe [at] example [dot] com', 'john.doe'],
    ['ring +91 98765 43210', '98765 43210'], ['ring (415) 555-0132', '555-0132'], ['UK 020 7946 0958', '7946 0958'],
    ['Phone: 2345 6789', '2345 6789'], ['from 0044 20 7946 0958', '7946 0958'],
    ['She lives at 42 MG Road, Bengaluru 560001.', '42 MG Road', '560001'],
    ['Office: 221B Baker Street, London NW1 6XE', 'Baker Street', 'NW1 6XE'],
    ['Flat No 12, Green Heights, Koramangala 560034', 'Green Heights', '560034'],
    ['1600 Pennsylvania Avenue, Washington, DC 20500', 'Pennsylvania', '20500'],
    ['Send to P.O. Box 4521', 'Box 4521'], ['We are at 12.971599, 77.594566', '12.971599'],
  ]);
});

test('identity, money and health', () => {
  hides([
    ['SSN 123-45-6789', '123-45-6789'], ['aadhaar 2341 2341 2346', '2341 2346'], ['PAN ABCPE1234F', 'ABCPE1234F'],
    ['passport no: K1234567', 'K1234567'], ['GSTIN 29ABCDE1234F1Z5', '29ABCDE1234F1Z5'], ['CPF 123.456.789-09', '456.789'],
    ['Employee ID: EMP-20419', 'EMP-20419'], ['DOB: 14/03/1989', '14/03/1989'], ['born on 3 March 1990', '3 March 1990'],
    ['card 4111 1111 1111 1111.', '4111 1111'], ['exp 09/27 CVV 123', '09/27', '123'],
    ['IBAN GB82 WEST 1234 5698 7654 32', 'WEST 1234'], ['account no: 002301567891', '002301567891'],
    ['IFSC HDFC0001234', 'HDFC0001234'], ['pay naveen@okhdfcbank', 'naveen@okhdfcbank'],
    ['pay nav@okhdfc', 'nav@okhdfc'], ['UPI naveen@okhdfc.', 'naveen@okhdfc'],
    ['send to 9845022119@ybl', '9845022119@ybl'], ['upi://pay?pa=priya@oksbi&pn=Priya', 'priya@oksbi'],
    ['send ETH to 0x52908400098527886E0F7030069857D2E4169EE7', '0x5290840'],
    ['salary: ₹18,50,000', '18,50,000'], ['his CTC is 24 LPA', '24 LPA'],
    ['diagnosed with type 2 diabetes.', 'diabetes'], ['allergic to penicillin', 'penicillin'], ['She is HIV positive', 'HIV positive'],
    ['SIN 100 000 009', '100 000 009'], ['NHS number 100 000 0001', '100 000 0001'], ['Singapore S1234567D', 'S1234567D'],
    ['EIN 12-3456789', '12-3456789'], ['routing 100000007', '100000007'],
    ['VIN 1HGCM82633A004352', '1HGCM82633A004352'], ['IMEI 100000000000009', '100000000000009'],
    ['NPI 1000000004', '1000000004'], ['She is 92 years old', '92 years old'],
    ['seed phrase: abandon ability able about above absent absorb abstract absurd abuse access accident', 'abandon ability'],
    ['abandon ability able about above absent absorb abstract absurd abuse access accident', 'abandon ability'],
    ['Cookie: session=8a7b6c5d4e3f2a1b9c0d', '8a7b6c5d4e3f2a1b9c0d'],
    ['personnummer 19811228-0006', '19811228-0006'], ['RRN 900101-1000006', '900101-1000006'],
    ['My Number 100000000005', '100000000005'], ['IRD 100000008', '100000008'],
    ['Medicare 2000000021', '2000000021'], ['Iqama 1000000008', '1000000008'],
    ['MBI 1EG4TE5MK73', '1EG4TE5MK73'], ['LEI 5493001KJTIIGC8Y1R12', '5493001KJTIIGC8Y1R12'],
    ['NDC 0002-8215-01', '0002-8215-01'], ['CPT 99213', '99213'], ['INV-20419', 'INV-20419'],
    ['IMSI 310150123456789', '310150123456789'],
    ['https://bucket.s3.amazonaws.com/file?X-Amz-Signature=abcdef0123456789', 'X-Amz-Signature'],
    ['wallet 7EqQdEULxWcraVx3mXKFjc84LhCkMGZCkRuDpvcMwJeK', '7EqQdEULxWcraVx3mXKFjc84LhCkMGZCkRuDpvcMwJeK'],
  ]);
});

test('secrets and technical details', () => {
  hides([
    ['key sk-proj-abcdefghijklmnop1234', 'sk-proj-abc'], ['aws AKIAIOSFODNN7EXAMPLE', 'AKIAIOSF'],
    ['AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY', 'wJalrXUtnFEMI'],
    ['DB_PASSWORD=Summer2026!', 'Summer2026'], ['my password is hunter2!', 'hunter2'], ['"password": "p4ssw0rd"', 'p4ssw0rd'],
    ['postgres://admin:s3cretpw@db.example.com/x', 's3cretpw'],
    ['Authorization: Bearer abc123def456ghi789', 'abc123def456ghi789'],
    ['Your OTP is 482913', '482913'], ['482913 is your verification code', '482913'],
    ['https://x.com/cb?token=9f8e7d6c5b4a&x=1', '9f8e7d6c5b4a'], ['Cookie: sessionid=8a7b6c5d4e3f2a1b', '8a7b6c5d4e3f2a1b'],
    ['from 10.20.30.40.', '10.20.30.40'], ['from 2001:db8::8a2e:370:7334', '8a2e'], ['mac 3c:22:fb:4a:9e:01', '3c:22:fb'],
    ['cannot reach db01.prod.internal', 'db01.prod'], ['C:\\Users\\naveen\\Documents', 'naveen'], ['/home/priya/.env', 'priya'],
    ['username: jsmith42', 'jsmith42'], ['ping @naveen_k about it', '@naveen_k'],
    ['car KA 01 AB 1234 parked', 'KA 01 AB 1234'], ['Acme Technologies Pvt Ltd signed', 'Acme'],
  ]);
});

test('leaves ordinary text alone', () => {
  for (const text of [
    'Order 1234567890123 shipped on 2026-12-26 at 13:45:10.',
    'Version 1.2.3 costs $1,200.50 for 500 users.',
    'The token is expired. Use std::vector here.',
    'password: null, Hi team, Dear Sir',
    'Will you send the May report before June?',
    'Please update the Visual Studio Code extension for New York',
    'Hi Team, please review the Annual General Meeting notes',
    'We use Google Drive, Microsoft Teams and Amazon Web Services.',
    'const max_tokens = 4096; server on 127.0.0.1 port 8080',
    'Grace period ends in April. Mark the box.',
    'Machine learning is changing quarterly planning.',
    '@media (max-width: 720px) { } @param value',
    'const password = form.password.value; const apiKey = config.secrets.apiKey();',
    'Kind regards,\nThe Accounts Team',
  ]) assert.deepEqual(detect(text), [], `${text} -> ${safe(text)}`);
});

test('your own words are hidden', () => {
  assert.equal(safe('Project Bluebird ships', ['bluebird']), 'Project [TERM_1] ships');
});

test('overlapping finds leave nothing visible', () => {
  assert.equal(safe('write to priya@acme.com', ['acme']), 'write to [EMAIL_1]');
});

test('a UPI ID is one bank detail, not a name plus a leftover handle', () => {
  for (const text of ['naveen@okhdfc', 'pay nav@okhdfc now', 'UPI: Priya@okaxis']) {
    const finds = detect(text);
    const upi = finds.find((f) => f.type === 'BANK' && f.value.includes('@'));
    assert.ok(upi, text + ' -> ' + finds.map((f) => f.type + ':' + f.value).join(', '));
    assert.equal(finds.filter((f) => f.value === 'naveen' || f.value === 'nav' || f.value === 'Priya' || f.value.startsWith('@')).length, 0, text);
    assert.equal(safe(text).includes('@'), false, safe(text));
  }
  assert.equal(detect('mail naveen@okhdfc.com')[0]?.type, 'EMAIL');
});

test('same value gets the same label, and existing labels are not reused', () => {
  assert.equal(safe('[EMAIL_1] a@x.com b@x.com a@x.com'), '[EMAIL_1] [EMAIL_2] [EMAIL_3] [EMAIL_2]');
});

test('restore handles changed labels and holds secrets back', () => {
  const vault = {};
  const text = 'a@x.com password=hunter22';
  hide(text, detect(text), vault);
  assert.equal(restore('\\[email\\_1\\] and [PASSWORD_1] [PHONE_9]', vault), 'a@x.com and [PASSWORD_1] [PHONE_9]');
  assert.equal(restore('[PASSWORD_1]', vault, true), 'hunter22');
});

test('a new chat keeps its labels when the site assigns an address', () => {
  const pageId = 'page-1';
  assert.equal(conversationId('chatgpt.com', '/'), null);
  assert.equal(conversationId('chatgpt.com', '/g/g-abc'), null);
  assert.equal(conversationId('chatgpt.com', '/c/abc'), 'abc');
  assert.equal(conversationId('chatgpt.com', '/uc/abc'), 'abc');
  assert.equal(conversationId('chatgpt.com', '/g/g-abc/c/abc'), 'abc');
  assert.equal(conversationId('chatgpt.com', '/g/g-abc/uc/abc'), 'abc');
  assert.equal(conversationId('claude.ai', '/new'), null);
  assert.equal(conversationId('claude.ai', '/chat/xyz'), 'xyz');
  assert.equal(conversationId('gemini.google.com', '/app'), null);
  assert.equal(conversationId('gemini.google.com', '/u/1/app'), null);
  assert.equal(conversationId('gemini.google.com', '/app/conv1'), 'conv1');
  const fresh = vaultKey('chatgpt.com', '/', pageId);
  const gpt = vaultKey('chatgpt.com', '/g/g-abc', pageId);
  const assigned = vaultKey('chatgpt.com', '/c/abc', pageId);
  const guest = vaultKey('chatgpt.com', '/uc/abc', pageId);
  assert.notEqual(fresh, gpt);
  assert.equal(guest, 'v:chatgpt.com:abc');
  assert.equal(shouldCarryVault(true, false, fresh, assigned, pageId), true);
  assert.equal(shouldCarryVault(true, false, fresh, guest, pageId), true);
  assert.equal(shouldCarryVault(false, true, fresh, assigned, pageId), true);
  assert.equal(shouldCarryVault(false, false, fresh, assigned, pageId), false);
  assert.equal(shouldCarryVault(true, false, assigned, vaultKey('chatgpt.com', '/c/other', pageId), pageId), false);
  assert.equal(shouldCarryVault(false, false, vaultKey('chatgpt.com', '/c/local-chatgpt:1', pageId), assigned, pageId), true);
});

test('ChatGPT answers are read from the current reply markup', () => {
  const selectors = answerSelectors('chatgpt.com');
  assert.equal(selectors[0], '[data-message-author-role="assistant"]');
  for (const selector of [
    '[data-message-role="assistant"]',
    '[data-chatgpt-search-unit-key$=":assistant"]',
    '[data-content-search-unit-key$=":assistant"]',
  ]) assert.ok(selectors.includes(selector), selector);
  const content = readFileSync('dist/extension/content.js', 'utf8');
  const source = readFileSync('extension/src/content.ts', 'utf8');
  assert.match(content, /data-message-role="assistant"/);
  assert.match(source, /function press\(box: HTMLElement\) \{\n  markSent\(\);/);
  assert.match(source, /if \(!finds\.length && restoredAnswer\(\)\) \{\n    openRestore\(\);/);
  assert.match(source, /const anchor = badgeButton \?\? findComposer\(\);/);
  assert.match(source, /n \? 'Check' : \(readyAnswer \? 'Restore' : ''\)/);
  assert.match(content, /\(\?:c\|uc\)/);
});

test('kept values stay visible', () => {
  assert.equal(hide('a@x.com', detect('a@x.com'), {}, new Set(['a@x.com'])).safe, 'a@x.com');
});

test('a large paste stays fast', () => {
  const text = 'Priya Sharma <priya@acme.com> +91 98765 43210 from 10.0.0.5 about the quarterly review.\n'.repeat(600);
  const start = performance.now();
  detect(text);
  assert.ok(performance.now() - start < 1500, `${Math.round(performance.now() - start)}ms for ${text.length} characters`);
});

test('built code has no network calls or HTML injection', () => {
  // model/ort.js is the third-party runtime. It contains loaders we never use; the security rule below blocks them.
  for (const file of ['extension/content.js', 'extension/background.js', 'extension/sidepanel.js', 'web/main.js', 'web/model-worker.js']) {
    const code = readFileSync(`dist/${file}`, 'utf8');
    assert.doesNotMatch(code, /\b(fetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource|RTCPeerConnection|eval\s*\(|new Function|innerHTML|outerHTML|insertAdjacentHTML)/, file);
  }
});

test('the extension asks for nothing extra', () => {
  const manifest = JSON.parse(readFileSync('dist/extension/manifest.json', 'utf8'));
  assert.deepEqual(manifest.permissions, ['storage', 'sidePanel']);
  assert.equal(manifest.host_permissions, undefined);
  assert.equal(manifest.web_accessible_resources, undefined);
});

test('privacy and terms name a contact and describe extension storage', () => {
  const privacy = readFileSync('dist/web/privacy.html', 'utf8');
  const terms = readFileSync('dist/web/terms.html', 'utf8');
  for (const page of [privacy, terms]) {
    assert.match(page, /naveen\.manda1521@gmail\.com/);
    assert.doesNotMatch(page, /not published on this site yet/);
  }
  assert.match(privacy, /chrome\.storage\.session|Chrome session storage/);
  assert.match(privacy, /Limited Use/);
  assert.match(privacy, /Start checking/);
  assert.match(privacy, /https:\/\/maskeroo\.com\//);
});

test('the public site names maskeroo.com', () => {
  const pages = {
    'index.html': 'https://maskeroo.com/',
    'privacy.html': 'https://maskeroo.com/privacy.html',
    'terms.html': 'https://maskeroo.com/terms.html',
    'licenses.html': 'https://maskeroo.com/licenses.html',
  };
  for (const [file, url] of Object.entries(pages)) {
    const html = readFileSync(`dist/web/${file}`, 'utf8');
    assert.match(html, new RegExp(`rel="canonical" href="${url}"`));
  }
  const robots = readFileSync('dist/web/robots.txt', 'utf8');
  const sitemap = readFileSync('dist/web/sitemap.xml', 'utf8');
  assert.match(robots, /Sitemap: https:\/\/maskeroo\.com\/sitemap\.xml/);
  for (const url of Object.values(pages)) assert.match(sitemap, new RegExp(url.replaceAll('.', '\\.')));
  const manifest = JSON.parse(readFileSync('dist/extension/manifest.json', 'utf8'));
  assert.equal(manifest.homepage_url, 'https://maskeroo.com');
});

test('the site links to GitHub', () => {
  for (const file of ['index.html', 'privacy.html', 'terms.html', 'licenses.html']) {
    const html = readFileSync(`dist/web/${file}`, 'utf8');
    assert.match(html, /href="https:\/\/github\.com\/naveen-manda\/maskeroo"/);
    assert.doesNotMatch(html, /data-stars|api\.github\.com/);
  }
  const script = readFileSync('dist/web/main.js', 'utf8');
  assert.doesNotMatch(script, /api\.github\.com|github\.com\/naveen-manda\/maskeroo/);
});

test('neither the page nor the extension may open a connection', () => {
  const manifest = JSON.parse(readFileSync('dist/extension/manifest.json', 'utf8'));
  const pages = ['index.html', 'privacy.html', 'terms.html', 'licenses.html'].map((file) => readFileSync(`dist/web/${file}`, 'utf8'));
  for (const rule of [manifest.content_security_policy.extension_pages, ...pages.map((page) => page.match(/Content-Security-Policy" content="([^"]+)"/)[1])]) {
    assert.match(rule, /connect-src 'none'/);
    assert.doesNotMatch(rule, /'unsafe-eval'|'unsafe-inline'|https?:|\*/);
  }
});

const ort = await import('../packages/model/vendor/ort.wasm.bundle.min.mjs');
const { createModel, toFinds } = await import('../dist/test/model.mjs');
ort.env.logLevel = 'error';
Object.assign(ort.env.wasm, { numThreads: 1, wasmBinary: readFileSync('packages/model/vendor/ort-wasm-simd-threaded.wasm') });
const model = await createModel(ort, {
  model: readFileSync('assets/model/model_q4e.onnx'),
  tokenizer: JSON.parse(readFileSync('assets/model/tokenizer.json', 'utf8')),
  tags: JSON.parse(readFileSync('assets/model/config.json', 'utf8')).tags,
});
const deep = async (text) => hide(text, detect(text, [], await model.find(text)), {}).safe;

test('the model catches what the rules miss', async () => {
  for (const [text, value] of [
    ['Please thank Oluwaseyi Adegbuyi for covering my shift.', 'Adegbuyi'],
    ['She works at Brightmoor Dental and hates mornings.', 'Brightmoor'],
    ['会议由王秀英主持。', '王秀英'],
    ['प्रिया शर्मा कल आएंगी', 'शर्मा'],
  ]) {
    assert.ok(safe(text).includes(value), `the rules now catch this, so it no longer tests the model: ${text}`);
    assert.ok(!(await deep(text)).includes(value), `${value} is still visible: ${await deep(text)}`);
  }
});

test('the model leaves ordinary text and existing labels alone', async () => {
  for (const text of [
    'Can you help me write a polite reminder?',
    'Chrome 143.0.7499.40 renders the font differently.',
    'docker run -d -p 8080:80 nginx',
    'Please send [PERSON_1] the invoice for [ORG_1].',
    '',
  ]) assert.equal(await deep(text), text);
});

test('the model reads a long text to the end', async () => {
  const text = `${'The review went well and the plan stays as it is. '.repeat(120)}Please thank Oluwaseyi Adegbuyi.`;
  assert.ok((await deep(text)).endsWith('Please thank [PERSON_1].'));
});

test('model finds are grown to whole words and number noise is dropped', () => {
  const finds = (text, part, kind) => toFinds(text, [{ start: text.indexOf(part), end: text.indexOf(part) + part.length, kind }]).map((f) => f.value);
  assert.deepEqual(finds('ask gpritchard today', 'gprit', 'USERNAME'), ['gpritchard']);
  assert.deepEqual(finds('Order 4200000 units', '4200000', 'ADDRESS'), []);
  assert.deepEqual(finds('my member id 48213', '48213', 'ID_NUMBER'), ['48213']);
  assert.deepEqual(finds('press 8080 to continue', '8080', 'ID_NUMBER'), []);
  assert.deepEqual(finds('ISBN 978-0-306-40615-7', '978-0-306-40615-7', 'ID_NUMBER'), []);
});

test('medical, company and name details that need their context', () => {
  const found = (text) => detect(text).map((f) => f.value).join(' | ');
  for (const [text, value] of [
    ['Patient has a history of chronic kidney disease.', 'chronic kidney disease'],
    ['He is on warfarin since May.', 'warfarin'],
    ['Sertraline 50 mg each morning.', 'Sertraline'],
    ['The MRI shows a torn ACL and a small cyst.', 'cyst'],
    ['Invoice from Nimbuscraft Analytics Pvt. Ltd. is overdue.', 'Nimbuscraft Analytics Pvt. Ltd'],
    ['Please call Yuki Tanaka.', 'Yuki Tanaka'],
    ['mohammed farouk joins Monday', 'mohammed farouk'],
  ]) assert.ok(found(text).includes(value), text + ' -> ' + found(text));
});

test('general questions are left alone', () => {
  for (const text of [
    'Give me a short history of the Roman Empire.',
    'Check the version history of this file.',
    'He has a history of being late to meetings.',
    'Explain how insulin works in the human body.',
    'The scan shows a warning in the build log.',
    'Our Social Media team meets on Friday.',
    'We study Data Analytics and Digital Media.',
  ]) assert.deepEqual(detect(text), [], text);
});

test('pasted spreadsheets are read by their headers', () => {
  const values = (text) => detect(text).map((f) => f.value);
  const csv = values('name,base,bonus\nAiko Fujimoto,88000,7500\nRutendo Chikwanha,91000,8200');
  for (const value of ['Aiko Fujimoto', '88000', '7500', '8200']) assert.ok(csv.includes(value), value);
  const tsv = values('hostname\tip\towner\nfs-lon-01\t10.11.0.5\tgpritchard');
  for (const value of ['fs-lon-01', '10.11.0.5', 'gpritchard']) assert.ok(tsv.includes(value), value);
});

test('addresses, companies and health details in other forms', () => {
  const found = (text) => detect(text).map((f) => f.value).join(' | ');
  for (const [text, value] of [
    ['Neue Adresse: Lindenstraße 48, 50674 Köln.', 'Lindenstraße 48, 50674 Köln'],
    ['Livraison au 17 rue des Tilleuls, 69003 Lyon.', '17 rue des Tilleuls, 69003 Lyon'],
    ['O cliente Padaria Estrela do Sul Ltda atrasou.', 'Padaria Estrela do Sul Ltda'],
    ['Heads up: Nikolai has a severe peanut allergy.', 'peanut allergy'],
    ['Lab results: LDL: 172 mg/dL', '172 mg/dL'],
    ['base goes from $112,000 to $128,500 in April', '$128,500'],
    ['Domiciliul: Strada Mihai Eminescu nr. 27, bl. C4, ap. 18, Cluj-Napoca 400321.', 'bl. C4, ap. 18'],
  ]) assert.ok(found(text).includes(value), text + ' -> ' + found(text));
});

test('code and documentation are left alone', () => {
  for (const text of [
    'def greet(name: str) -> str:',
    'username = var.db_username',
    'Explain subnet masks. What does 10.0.0.0/8 actually cover?',
    'Why is base64(username:password) unsafe?',
    'What are the symptoms of a herniated disc?',
  ]) assert.deepEqual(detect(text), [], text);
});
