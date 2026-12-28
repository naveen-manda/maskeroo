// Everything with a recognizable shape or label. Names are handled in names.ts.
import { STOP } from './name-lists';
import { HEALTH_RULES } from './health';
import type { Find, Rule } from './types';

const digits = (s: string) => s.replace(/\D/g, '');
const digitsBetween = (min: number, max: number) => (s: string) => digits(s).length >= min && digits(s).length <= max;

function luhn(s: string): boolean {
  const d = digits(s);
  let sum = 0;
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[d.length - 1 - i]);
    if (i % 2) n = n * 2 > 9 ? n * 2 - 9 : n * 2;
    sum += n;
  }
  return sum % 10 === 0;
}
const card = (s: string) => /^[2-6]/.test(digits(s)) && digitsBetween(13, 19)(s) && !/^(\d)\1+$/.test(digits(s)) && luhn(s);

// Aadhaar checksum
const VD = ['0123456789', '1234067895', '2340178956', '3401289567', '4012395678', '5987604321', '6598710432', '7659821043', '8765932104', '9876543210'];
const VP = ['0123456789', '1576283094', '5803796142', '8916043527', '9453126870', '4286573901', '2793806415', '7046913258'];
function verhoeff(s: string): boolean {
  let c = 0;
  const d = digits(s);
  for (let i = 0; i < d.length; i++) c = Number(VD[c][Number(VP[i % 8][Number(d[d.length - 1 - i])])]);
  return c === 0;
}

function iban(s: string): boolean {
  const v = s.replace(/ /g, '');
  if (v.length < 15 || v.length > 34) return false;
  let rest = 0;
  for (const ch of v.slice(4) + v.slice(0, 4)) rest = Number(`${rest}${parseInt(ch, 36)}`) % 97;
  return rest === 1;
}

const dni = (s: string) => {
  const v = s.replace(/[- ]/g, '').replace(/^X/, '0').replace(/^Y/, '1').replace(/^Z/, '2');
  return 'TRWAGMYFPDXBNJZSQVHLCKE'[Number(v.slice(0, -1)) % 23] === v.slice(-1);
};
const chinaId = (s: string) => {
  const weights = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
  return '10X98765432'[weights.reduce((sum, w, i) => sum + w * Number(s[i]), 0) % 11] === s[17].toUpperCase();
};
const luhnOk = (s: string) => luhn(s) && !/^(\d)\1+$/.test(digits(s));
const cpf = (s: string) => {
  const d = digits(s);
  if (d.length !== 11 || /^(\d)\1+$/.test(d)) return false;
  const check = (len: number) => {
    const sum = [...d.slice(0, len)].reduce((n, ch, i) => n + Number(ch) * (len + 1 - i), 0);
    const rest = (sum * 10) % 11;
    return (rest === 10 ? 0 : rest) === Number(d[len]);
  };
  return check(9) && check(10);
};
const cnpj = (s: string) => {
  const d = digits(s);
  if (d.length !== 14 || /^(\d)\1+$/.test(d)) return false;
  const check = (len: number) => {
    const weights = len === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const sum = weights.reduce((n, w, i) => n + w * Number(d[i]), 0);
    const rest = sum % 11;
    return (rest < 2 ? 0 : 11 - rest) === Number(d[len]);
  };
  return check(12) && check(13);
};
const nhs = (s: string) => {
  const d = digits(s);
  if (d.length !== 10) return false;
  const sum = [...d.slice(0, 9)].reduce((n, ch, i) => n + Number(ch) * (10 - i), 0);
  const check = 11 - (sum % 11);
  return (check === 11 ? 0 : check) === Number(d[9]) && check !== 10;
};
const nir = (s: string) => {
  const v = s.replace(/\s/g, '').toUpperCase().replace('2A', '19').replace('2B', '18');
  if (!/^\d{15}$/.test(v)) return false;
  return 97 - (Number(v.slice(0, 13)) % 97) === Number(v.slice(13));
};
const bsn = (s: string) => {
  const d = digits(s);
  if (d.length !== 9 || d === '000000000') return false;
  const sum = [...d].reduce((n, ch, i) => n + Number(ch) * (i === 8 ? -1 : 9 - i), 0);
  return sum % 11 === 0;
};
const tfn = (s: string) => {
  const d = digits(s);
  const weights = d.length === 9 ? [1, 4, 3, 7, 5, 8, 6, 9, 10] : d.length === 8 ? [10, 7, 8, 4, 6, 3, 5, 1] : [];
  return weights.length > 0 && weights.reduce((n, w, i) => n + w * Number(d[i]), 0) % 11 === 0;
};
const steuer = (s: string) => {
  const d = digits(s);
  if (d.length !== 11 || d[0] === '0') return false;
  let product = 10;
  for (let i = 0; i < 10; i++) {
    let sum = (Number(d[i]) + product) % 10;
    if (sum === 0) sum = 10;
    product = (sum * 2) % 11;
  }
  const check = 11 - product;
  return (check === 10 ? 0 : check) === Number(d[10]);
};
const nric = (s: string) => {
  const weights = [2, 7, 6, 5, 4, 3, 2];
  const sum = weights.reduce((n, w, i) => n + w * Number(s[i + 1]), 0) + ('TGU'.includes(s[0]) ? 4 : 0);
  const table = s[0] === 'S' || s[0] === 'T' ? 'JZIHGFEDCBA' : 'XWUTRQPNMLK';
  return table[sum % 11] === s[8];
};
const aba = (s: string) => {
  const d = digits(s);
  return d.length === 9 && (3 * (Number(d[0]) + Number(d[3]) + Number(d[6])) + 7 * (Number(d[1]) + Number(d[4]) + Number(d[7])) + Number(d[2]) + Number(d[5]) + Number(d[8])) % 10 === 0;
};
const vin = (s: string) => {
  const map: Record<string, number> = { A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8, J: 1, K: 2, L: 3, M: 4, N: 5, P: 7, R: 9, S: 2, T: 3, U: 4, V: 5, W: 6, X: 7, Y: 8, Z: 9 };
  const weights = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];
  const sum = [...s.toUpperCase()].reduce((n, ch, i) => n + (map[ch] ?? Number(ch)) * weights[i], 0);
  const check = sum % 11;
  return (check === 10 ? 'X' : String(check)) === s[8].toUpperCase();
};
const npi = (s: string) => luhn(`80840${digits(s)}`) && digits(s).length === 10;
const personnummer = (s: string) => {
  const d = digits(s);
  const ten = d.length === 12 ? d.slice(2) : d;
  return ten.length === 10 && luhn(ten);
};
const rrn = (s: string) => {
  const d = digits(s);
  if (d.length !== 13) return false;
  const weights = [2, 3, 4, 5, 6, 7, 8, 9, 2, 3, 4, 5];
  const sum = weights.reduce((n, w, i) => n + w * Number(d[i]), 0);
  return (11 - (sum % 11)) % 10 === Number(d[12]);
};
const myNumber = (s: string) => {
  const d = digits(s);
  if (d.length !== 12) return false;
  const weights = [6, 5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
  const sum = weights.reduce((n, w, i) => n + w * Number(d[i]), 0);
  const rest = sum % 11;
  return (rest <= 1 ? 0 : 11 - rest) === Number(d[11]);
};
const ird = (s: string) => {
  const raw = digits(s);
  if (raw.length < 8 || raw.length > 9) return false;
  const d = raw.padStart(9, '0');
  const score = (weights: number[]) => weights.reduce((n, w, i) => n + w * Number(d[i]), 0) % 11;
  let rest = score([3, 2, 7, 6, 5, 4, 3, 2]);
  if (rest === 0) return d[8] === '0';
  let check = 11 - rest;
  if (check === 10) {
    rest = score([7, 4, 3, 2, 5, 2, 7, 6]);
    if (rest === 0) return d[8] === '0';
    check = 11 - rest;
    if (check === 10) return false;
  }
  return Number(d[8]) === check;
};
const medicareAu = (s: string) => {
  const d = digits(s);
  if (d.length !== 10 && d.length !== 11) return false;
  const weights = [1, 3, 7, 9, 1, 3, 7, 9];
  return weights.reduce((n, w, i) => n + w * Number(d[i]), 0) % 10 === Number(d[8]);
};
const lei = (s: string) => {
  const v = s.replace(/\s/g, '').toUpperCase();
  if (!/^[A-Z0-9]{20}$/.test(v) || !/[A-Z]/.test(v) || !/\d/.test(v)) return false;
  let rest = 0;
  for (const ch of v) rest = Number(`${rest}${parseInt(ch, 36)}`) % 97;
  return rest === 1;
};
const shannon = (s: string) => {
  const freq = new Map<string, number>();
  for (const ch of s) freq.set(ch, (freq.get(ch) ?? 0) + 1);
  let h = 0;
  for (const n of freq.values()) {
    const p = n / s.length;
    h -= p * Math.log2(p);
  }
  return h;
};
const highEntropy = (s: string) => {
  if (s.length < 20 || s.length > 64) return false;
  if (/^[0-9a-fA-F]+$/.test(s)) return false;
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)) return false;
  if (/^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)+$/.test(s)) return false;
  if (!/\d/.test(s) && !/[^A-Za-z0-9._-]/.test(s)) return false;
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(s)).length;
  return classes >= 3 && shannon(s) >= 3.5;
};

const PLACEHOLDER = /^(null|nil|none|true|false|undefined|empty|redacted|hidden|changeme|process\.env.*|os\.environ.*|\$\{.*|\$\(.*|\[.*|<.*|\{.*|\*+|x+|\.+|(?:your|my)[_-].*|.*[_-]here|example|replace[_-]?me|todo)$/i;
const NOT_A_PASSWORD = /^(reset|required|expired|incorrect|invalid|wrong|changed|field|policy|please|protected|strength|manager|the|your|this|that|must|should|cannot)$/i;
/** Code such as form.password.value or readSecret(), not the secret itself. */
const CODE = /^[A-Za-z_$][\w$]*(?:(?:\.[A-Za-z_$][\w$]*)+(?:\(.*)?|\(.*)$/;
const password = (s: string) => !PLACEHOLDER.test(s) && !NOT_A_PASSWORD.test(s) && !CODE.test(s);
const secret = (s: string) => password(s) && s.length >= 6 && !/^\d{1,7}$/.test(s) && (/[^A-Za-z]/.test(s) || s.length >= 12);
const hasDigits = (n: number) => (s: string) => digits(s).length >= n;
const notDate = (s: string) => !/^(\d{4}-\d\d-\d\d|\d{1,2}[/.]\d{1,2}[/.]\d{2,4})$/.test(s);
const publicIp = (s: string) => !/^(127\.|0\.0\.0\.0|255\.|::1$|::$)/.test(s);

const MONTH = '(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)';
const DATE = `(?:\\d{1,2}[/.-]\\d{1,2}[/.-]\\d{2,4}|\\d{4}[/.-]\\d{1,2}[/.-]\\d{1,2}|\\d{1,2}(?:st|nd|rd|th)?[ -]${MONTH}\\.?,?[ -]\\d{2,4}|${MONTH}\\.? \\d{1,2}(?:st|nd|rd|th)?,? \\d{4})`;
const LINK = `["']?[ \\t]*(?:is|was|are|:|=|#|-)?[ \\t]*["'(]?`; // what sits between a label and its value
const NUMBER = `(?:[ \\t]*(?:no\\.?|number|num|#|id|code))?`;

const re = (source: string, flags = 'gi') => new RegExp(source, flags);

// Street words used to recognize postal addresses.
const STREET = '(?:Street|St|Road|Rd|Avenue|Ave|Boulevard|Blvd|Lane|Ln|Drive|Dr|Court|Ct|Place|Pl|Square|Sq|Terrace|Way|Highway|Hwy|Parkway|Pkwy|Circle|Crescent|Close|Marg|Nagar|Salai|Layout|Colony|Enclave|Towers?|Apartments?|Residency|Gardens?|Sector|Cross|Main|Mews|Wharf|Grove)';
const AREA = `(?:,[ \\t]*(?:(?:off|near|opp\\.?|opposite|behind) )?[A-Z0-9][\\w'-]*(?:[ \\t]+[A-Z0-9][\\w'-]*){0,4})`;
const POSTCODE_TAIL = `(?:[ \\t,–-]+(?:[A-Z]{2}[ \\t]+)?\\d{5,6}(?:-\\d{4})?)?`;
const CITIES = '(?:Bengaluru|Bangalore|Mumbai|New Delhi|Delhi|Chennai|Hyderabad|Pune|Kolkata|Ahmedabad|Jaipur|Kochi|Noida|Gurugram|Gurgaon|Mysuru|Mysore|Lucknow|Indore|Nagpur|Coimbatore|Chandigarh|Thane|Surat|Patna|Bhopal|Vadodara|Mangaluru|Visakhapatnam)';
const STATES = '(?:AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|DC)';

/** A company name needs a word of its own: not just "Social Media" or "Our Trading". */
const named = (s: string) => s.split(/\s+/).slice(0, -1).some((w) => !STOP.has(w.toLowerCase().replace(/[^\p{L}]/gu, '')));

export const RULES: Rule[] = [
  // Keys and tokens with a known shape
  { type: 'KEY', re: /-----BEGIN [A-Z ]*PRIVATE KEY(?: BLOCK)?-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY(?: BLOCK)?-----|$)/g },
  { type: 'KEY', re: /\b(?:sk-[A-Za-z0-9_-]{16,}|(?:sk|rk|pk|rzp|whsec)_(?:live|test)_[A-Za-z0-9]{10,}|(?:AKIA|ASIA)[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|glpat-[A-Za-z0-9_-]{20,}|AIza[0-9A-Za-z_-]{35}|xox[abposr]-[A-Za-z0-9-]{10,}|SG\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,}|npm_[A-Za-z0-9]{36}|hf_[A-Za-z0-9]{30,}|pypi-[A-Za-z0-9_-]{40,}|SK[0-9a-f]{32}|AC[0-9a-f]{32}|key-[0-9a-f]{32}|shp(?:at|ss)_[0-9a-fA-F]{32}|dop_v1_[0-9a-f]{64})/g },
  { type: 'SECRET', re: /https:\/\/(?:hooks\.slack\.com\/services|discord(?:app)?\.com\/api\/webhooks)\/[^\s"'<>]+/g },
  { type: 'SECRET', re: /\bya29\.[A-Za-z0-9_-]{20,}/g },
  { type: 'SECRET', re: /\b\d{8,10}:[A-Za-z0-9_-]{35}\b/g }, // Telegram bot
  { type: 'SECRET', re: /\beyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}/g },
  { type: 'SECRET', re: /\bBearer\s+([A-Za-z0-9._~+/=-]{12,})/g },
  { type: 'SECRET', re: /\bBasic\s+([A-Za-z0-9+/]{12,}={0,2})(?![\w])/g, ok: (s) => /[0-9=+/]/.test(s) || /[a-z][A-Z]/.test(s) },
  { type: 'SECRET', re: /(?:AccountKey|SharedAccessKey|SharedAccessSignature)=([^;\s"']{16,})/g },
  { type: 'SECRET', re: /[?&](?:token|key|api_?key|access_token|refresh_token|auth|sig|signature|password|passwd|pwd|secret|code|session|sid|otp|email|user|account|ssn|redirect_uri)=([^&\s#"'<>]{4,})/gi, ok: password },
  { type: 'SECRET', re: /https:\/\/[^\s"'<>]+[?&](?:X-Amz-Signature|X-Goog-Signature)=[^\s"'<>]+/gi },
  { type: 'SECRET', re: /https:\/\/(?:outlook\.office\.com\/webhook|[a-z0-9.-]+\.webhook\.office\.com)\/[^\s"'<>]+/gi },
  { type: 'SECRET', re: /[?&](?:X-Amz-Signature|X-Amz-Credential|X-Goog-Signature)=([^&\s#"'<>]{8,})/gi },
  { type: 'SECRET', re: /\b(?:Cookie|X-Api-Key|X-Auth-Token)[ \t]*:[ \t]*([^\n]{8,})/gi, ok: secret },
  { type: 'KEY', re: /\barn:aws:[a-z0-9-]+:[a-z0-9-]*:\d{12}:[^\s"'<>]+/gi },
  { type: 'SECRET', re: /\b(?:session_?id|sessid|sid|jsessionid|phpsessid|csrf_?token|auth_token|refresh_token)["']?[ \t]*[=:][ \t]*["']?([^\s;,"'=]{8,})/gi, ok: secret },

  // Passwords and secrets named by a label
  { type: 'PASSWORD', re: /\b[a-z][a-z0-9+.-]*:\/\/([^\s:@/"']*:[^\s@/"']+)@/gi }, // user and password
  { type: 'PASSWORD', re: /(?:[A-Za-z]_PASS|\bPASS)[ \t]*=[ \t]*["']?([^\s"';&]{4,})/g, ok: password },
  { type: 'PASSWORD', re: /\b(?:mysql|mysqldump|mariadb|sshpass)\b[^\n]*?[ \t]-p[ \t]?([^\s-][^\s]{3,})/g, ok: password },
  { type: 'SECRET', re: /\b(?:backup|recovery)[ -]codes?(?:[^\n:]{0,60}?:|[ \t]+(?:are|is))[ \t]*((?:[A-Za-z0-9]{4,8}(?:-[A-Za-z0-9]{4,8})?)(?:[ \t]*,?[ \t]*[A-Za-z0-9]{4,8}-[A-Za-z0-9]{4,8})*)/gi, ok: hasDigits(1) },
  { type: 'SECRET', re: /\b(?:gate|door|entry|access|locker|alarm|safe|wifi) (?:code|pin)\b[^\n\d]{0,30}?\b(?:is|:|=)[ \t]*(\d{3,8}#?)/gi },
  { type: 'PASSWORD', re: /(?:password|passwd|pwd|passphrase|passcode|contraseña)(?:[_-][A-Za-z0-9]{1,12})?["']?[ \t]*(?:=>|[:=])[ \t]*["']?([^\s"',;&<>]{4,})/gi, ok: password },
  { type: 'PASSWORD', re: /(?:password|passwd|pwd|passcode|passphrase)[ \t]+(?:is|was)[ \t]+["']?([^\s"',;]*[0-9!@#$%^&*_][^\s"',;]*)/gi, ok: (s) => s.replace(/\.$/, '').length >= 4 },
  { type: 'PASSWORD', re: /(?:password|passwd|pwd|passcode)[ \t]+(?:was[ \t]+)?(?:changed|reset|set|updated)[ \t]+to[ \t]+["']?([^\s"',;]{4,})/gi, ok: password },
  { type: 'SECRET', re: /(?:secret|api[_-]?key|access[_-]?key|private[_-]?key|client[_-]?secret|auth[_-]?key|encryption[_-]?key|signing[_-]?key|token|credential)s?(?:[_-][A-Za-z0-9]{1,16}){0,3}["']?[ \t]*(?:=>|[:=])[ \t]*["']?([^\s"',;&<>()]{6,})/gi, ok: secret },
  { type: 'SECRET', re: /\b(?:pin(?![ -]?code)|otp|cvv2?|cvc2?|security code|verification code|one[- ]time (?:code|password|pin)|2fa code|mfa code|auth code)\b(?:[ \t]*(?:code|number|no\.?))?[ \t]*(?:is|was|:|=|#|-)?[ \t]*(\d{3,8})\b/gi },
  { type: 'SECRET', re: /\b(\d{4,8})[ \t]+is[ \t]+(?:your|the|my)[ \t]+(?:[\w-]+[ \t]+){0,2}?(?:otp|pin|passcode|verification code|one[- ]time)/gi },
  { type: 'PASSWORD', re: /\b(?:password|passwd|pwd)[ \t]+((?=\S*[!@#$%^&*])(?=\S*\d)\S{6,})/gi, ok: password },
  { type: 'PASSWORD', re: /(?:contraseña|mot de passe|passwort|kennwort|senha|hasło)[^\n:=]{0,30}?(?:[ \t](?:es|est|ist|é|jest)[ \t]|[:=])[ \t]*((?=\S*[\d!@#$%^&*_])[^\s,;]{4,})/gi, ok: password },
  { type: 'USER', re: /\busername[ \t]+([a-z][\w.-]{3,})(?=[ \t]*[,;\/][^\n]{0,30}?password)/g },
  { type: 'SECRET', re: /(?:code de (?:la porte|l['’]entrée)|código de la puerta|Türcode)[^\n\d]{0,15}?([0-9A-Z]{4,8})\b/gi, ok: hasDigits(2) },
  // Long random strings that match nothing else
  { type: 'SECRET', re: /(?<![\w/+=-])(?=[A-Za-z0-9_+=-]*[a-z])(?=[A-Za-z0-9_+=-]*[A-Z])[A-Za-z0-9_+=-]{32,}(?![\w/+=-])/g, ok: (s) => (s.match(/\d/g)?.length ?? 0) >= 4 },
  { type: 'SECRET', re: /(?<![\w/+=.-])[A-Za-z0-9_+=./-]{20,64}(?![\w/+=.-])/g, ok: highEntropy },

  // Cards and banking
  { type: 'CARD', re: /(?<![\w+])(?:\d[ -]?){12,18}\d(?!\w)/g, ok: card },
  { type: 'CARD', re: /(?:credit|debit) ?card(?:[ \t]*(?:no\.?|number|#))?[ \t]*(?:is|:|=|-)?[ \t]*((?:\d[ -]?){12,18}\d)/gi },
  { type: 'CARD', re: /\b(?:exp(?:iry|ires|iration)?(?: date)?|valid (?:thru|till|until))[ \t]*(?::|is|-)?[ \t]*(\d{1,2}[ \t]?\/[ \t]?\d{2,4})\b/gi },
  { type: 'BANK', re: /\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){2,7}(?: ?[A-Z0-9]{1,3})?\b/g, ok: iban },
  { type: 'BANK', re: /\b[A-Z]{4}0[A-Z0-9]{6}\b/g, ok: (s) => /\d{3}/.test(s) }, // IFSC
  { type: 'BANK', re: /(?:a\/c|\baccount|\bacct)\.?(?:[ \t]*(?:no\.?|number|num|#))?[ \t]*(?:is|:|=|#|-)?[ \t]*(\d[\d -]{6,20}\d)\b/gi, ok: digitsBetween(7, 18) },
  { type: 'BANK', re: /\b(?:routing|aba|sort ?code|bsb|transit)(?:[ \t]*(?:no\.?|number|#))?[ \t]*(?:is|:|=|-)?[ \t]*(\d{2,3}[- ]?\d{2,3}[- ]?\d{0,3})\b/gi, ok: (s) => digits(s).length === 9 ? aba(s) : digitsBetween(6, 8)(s) },
  { type: 'CRYPTO', re: /\b(?:seed phrase|recovery phrase|mnemonic)\b[ \t]*(?:is|:)?[ \t]*((?:[a-z]+[ \t]+){11}(?:(?:[a-z]+[ \t]+){12})?[a-z]+)\b/gi },
  { type: 'CRYPTO', re: /(?<![\w])r[1-9A-HJ-NP-Za-km-z]{24,34}(?![\w])/g, ok: (s) => /[a-z]/.test(s) && /[A-Z]/.test(s) && /\d/.test(s) },
  { type: 'BANK', re: /\b(?:swift|bic)(?:[ \t]*code)?[ \t]*(?:is|:|=|-)?[ \t]*([A-Za-z]{6}[A-Za-z0-9]{2}(?:[A-Za-z0-9]{3})?)\b/gi, ok: (s) => s === s.toUpperCase() },
  // UPI IDs are local@handle with no dot in the handle. Emails keep the dot and stay EMAIL.
  { type: 'BANK', re: /(?<![\w.+-])(?:\d{8,12}|[A-Za-z0-9](?:[\w.-]{0,254}[A-Za-z0-9])?)@[A-Za-z][A-Za-z0-9]{1,63}(?!\.[A-Za-z0-9]|[\w-])/g },
  { type: 'CRYPTO', re: /\b0x[a-fA-F0-9]{40}\b/g },
  { type: 'CRYPTO', re: /(?<![\w])T[1-9A-HJ-NP-Za-km-z]{33}(?![\w])/g, ok: (s) => /[a-z]/.test(s) && /\d/.test(s) }, // TRON
  { type: 'CRYPTO', re: /\bbc1[ac-hj-np-z02-9]{25,62}\b/g },
  { type: 'CRYPTO', re: /(?<![\w])[13][a-km-zA-HJ-NP-Z1-9]{25,34}(?![\w])/g, ok: (s) => /[a-z]/.test(s) && /[A-Z]/.test(s) },
  { type: 'CRYPTO', re: /\b(?:solana|sol|wallet)[^\n]{0,40}?\b([1-9A-HJ-NP-Za-km-z]{32,44})\b/gi, ok: (s) => /[a-z]/.test(s) && /[A-Z]/.test(s) && /\d/.test(s) },

  { type: 'BANK', re: /\bpix\b[^\n]{0,60}?([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/gi },
  { type: 'BANK', re: /\b(?:[A-Z][A-Za-z]*[Bb]ank|UBA|Kuda|Opay|Zenith)[ \t]+(\d{10,18})\b/g },

  // Government and personal ID numbers
  { type: 'ID', re: /(?:steuer-?id(?:entifikationsnummer)?|s[ée]curit[ée] sociale|\bNIN\b|\bBVN\b|KRA PIN|\bPESEL\b|マイナンバー)[ \t]*(?:ist\b|est\b|es\b|is\b|na\b|は|:|=)?[ \t]*([A-Z]?\d(?:[ ]?\d){5,24}[A-Z]?)/gi, ok: (s) => digits(s).length >= 6 },
  { type: 'DOB', re: /(?:nascid[oa] em|n[ée]e? le|geboren am|fecha de nacimiento|date de naissance|data de nascimento)[ \t]*:?[ \t]*(\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4})/gi },
  { type: 'VEHICLE', re: /\b[A-Z]{2}\d{2} [A-Z]{3}\b/g }, // UK plate
  { type: 'ID', re: /\b(?!000|666|9\d\d)\d{3}-(?!00)\d{2}-(?!0000)\d{4}\b/g }, // US SSN
  { type: 'ID', re: /\b9\d{2}-[5-9]\d-\d{4}\b/g }, // US ITIN
  { type: 'ID', re: /(?<![\w+])[2-9]\d{3}[ -]?\d{4}[ -]?\d{4}(?![ -]?\d)/g, ok: verhoeff }, // Aadhaar
  { type: 'ID', re: /\b[A-Z]{3}[ABCFGHLJPT][A-Z]\d{4}[A-Z]\b/g }, // PAN
  { type: 'ID', re: /\b\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b/g }, // GSTIN
  { type: 'ID', re: /\b(?!BG|GB|NK|KN|TN|NT|ZZ)[A-CEGHJ-PR-TW-Z][A-CEGHJ-NPR-TW-Z] ?\d{2} ?\d{2} ?\d{2} ?[A-D]\b/g }, // UK NI
  { type: 'ID', re: /\b(?:\d{8}|[XYZ]\d{7})-?[A-Z]\b/g, ok: dni }, // Spain
  { type: 'ID', re: /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g, ok: cpf }, // Brazil CPF
  { type: 'ID', re: /\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/g, ok: cnpj }, // Brazil CNPJ
  { type: 'ID', re: /\b[STFGM]\d{7}[A-Z]\b/g, ok: nric }, // Singapore, checksum
  { type: 'ID', re: /\b\d{2}-\d{7}\b/g }, // US EIN
  { type: 'ID', re: /\b[A-Z]{4}\d{5}[A-Z]\b/g }, // India TAN
  { type: 'ID', re: /\b[A-Z]{4}\d{6}[HM][A-Z]{5}[A-Z0-9]\d\b/g }, // Mexico CURP
  { type: 'ID', re: /\b(?:nhs|nino|sin|bsn|tfn|nir|steuer(?:-?id)?|personnummer|my number|rrn)(?:[ \t]*(?:no\.?|number|#))?[ \t]*(?:is|:|=|-)?[ \t]*([A-Z0-9][A-Z0-9 -]{6,18}[A-Z0-9])/gi, ok: (s) => {
    const d = digits(s);
    if (d.length === 10 && nhs(s)) return true;
    if (d.length === 9 && (luhnOk(s) || bsn(s) || tfn(s))) return true;
    if (d.length === 8 && tfn(s)) return true;
    if (d.length === 11 && steuer(s)) return true;
    if (d.length === 15 && nir(s)) return true;
    return d.length >= 8;
  } },
  { type: 'ID', re: /\b[1-9]\d{5}(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx]\b/g, ok: chinaId },
  { type: 'ID', re: /\b(?:\d{6}|\d{8})[-+]\d{4}\b/g, ok: personnummer },
  { type: 'ID', re: /\b\d{6}-[1-8]\d{6}\b/g, ok: rrn },
  { type: 'ID', re: /\b[1-9][AC-HJ-KM-NP-RT-Y][AC-HJ-KM-NP-RT-Y0-9]\d[AC-HJ-KM-NP-RT-Y][AC-HJ-KM-NP-RT-Y0-9]\d[AC-HJ-KM-NP-RT-Y]{2}\d{2}\b/g },
  { type: 'ID', re: /\b[A-Z0-9]{20}\b/g, ok: lei },
  { type: 'ID', re: /\b(?:medicare|ird|utr|vat|rfc|iqama|imsi|iccid|duns|ehic|mbi|my number|lei)(?:[ \t]*(?:no\.?|number|#|id))?[ \t]*(?:is|:|=|-)?[ \t]*([A-Z0-9][A-Z0-9 -]{6,22}[A-Z0-9])/gi, ok: (s) => {
    const d = digits(s);
    if (d.length === 10 && medicareAu(s)) return true;
    if (d.length === 12 && myNumber(s)) return true;
    if ((d.length === 8 || d.length === 9) && ird(s)) return true;
    if (d.length === 10 && /^[12]/.test(d) && luhnOk(s)) return true;
    if (lei(s)) return true;
    return /[A-Z]/i.test(s) ? s.replace(/\s/g, '').length >= 8 : d.length >= 8;
  } },
  { type: 'ID', re: /\b[A-Z]{6}\d{2}[A-EHLMPR-T]\d{2}[A-Z]\d{3}[A-Z]\b/g }, // Italy
  { type: 'ID', re: /\b784-?\d{4}-?\d{7}-?\d\b/g }, // UAE
  { type: 'ID', re: re(`\\b(?:passport|driving licen[cs]e|driver'?s? licen[cs]e|licen[cs]e|dl|voter(?: id)?|epic|employee id|emp id|staff id|student id|customer id|client id|patient id|mrn|medical record|member(?:ship)? id|national id|tax id|tin|ein|sin|nhs|tfn|ssn|social security|aadhaar|aadhar|uan|pf|esic)\\b${NUMBER}${LINK}([A-Z0-9][A-Z0-9/-]{3,24}(?:[ -]\\d{3,12}){0,3})`), ok: hasDigits(4) },
  { type: 'ID', re: re(`\\b(?:policy|claim|case|file|roll|registration|insurance|reference|certificate|enrol?ment)[ \\t]*(?:no\\.?|number|num|#|id)[ \\t]*(?:is|:|=|#|-)?[ \\t]*([A-Z0-9][A-Z0-9/-]{3,24})`), ok: hasDigits(4) },

  // Dates of birth, health and pay
  { type: 'DOB', re: re(`(?:\\bdob\\b|d\\.o\\.b\\.?|date of birth|birth ?date|birthday|\\bborn(?: on)?)${LINK}(${DATE})`) },
  { type: 'SALARY', re: /(?:salary|\bctc|compensation|annual income|income|net worth|balance|pay package|stipend|bonus|earns?|earning|paid)\b(?:[ \t]+(?:of|is|was|at|to))?[ \t]*(?::|=|-)?[ \t]*((?:[$₹€£¥]|Rs\.?|INR|USD|EUR|GBP|AED)[ \t]?\d[\d,]*(?:\.\d+)?(?:[ \t]?(?:k|lakhs?|lacs?|LPA|crores?|cr|million|mn|billion)\b)?|\d[\d,]*(?:\.\d+)?[ \t]?(?:k|lakhs?|lacs?|LPA|crores?|million)\b|\d{1,3}(?:,\d{2,3})+)/gi },

  { type: 'SALARY', re: /(?<![\w.])\d{1,3}(?:\.\d+)?[ \t]?LPA\b/gi },
  { type: 'SALARY', re: /\b(?:I make|makes)[ \t]+(\d{2,3}(?:\.\d)?k)\b(?![ \t]+(?:requests|users|views|calls))/gi },
  { type: 'SALARY', re: /\d{1,4}万円/g },

  // Contact details
  { type: 'EMAIL', re: /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)*\.\p{L}{2,}/gu },
  { type: 'EMAIL', re: /\b[\w.+-]+[ \t]*(?:\[at\]|\(at\)|\{at\}| at )[ \t]*[\w-]+(?:[ \t]*(?:\[dot\]|\(dot\)|\{dot\}| dot )[ \t]*(?:com|org|net|in|io|co|edu|gov|uk|ai))+\b/gi },
  { type: 'EMAIL', re: /\b[\w.+-]+[ \t]*(?:\[at\]|\(at\)|\{at\})[ \t]*[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}\b/gi },
  { type: 'PHONE', re: /(?<![\w.])0[1-9](?:[ .]\d{2}){4}(?![\w]|[ .]\d)/g }, // France
  { type: 'PHONE', re: /(?<![\w+])\+\d{1,3}[ .-]?(?:\(\d{1,5}\)[ .-]?)?(?:\d{1,5}[ .-]?){1,4}\d{2,}/g, ok: digitsBetween(8, 15) },
  { type: 'PHONE', re: /(?<![\w+.-])00[1-9]\d{0,2}[ .-]?(?:\d{2,5}[ .-]?){2,4}\d{1,4}(?![\w-])/g, ok: digitsBetween(11, 17) },
  { type: 'PHONE', re: /(?<![\w.-])(?:1[ .-])?(?:\(\d{3}\)[ .-]?|\d{3}[ .-])\d{3}[ .-]\d{4}(?![\w.-]?\d)/g },
  { type: 'PHONE', re: /(?<![\w.-])\(\d{2,4}\)[ ]?\d{4,5}[ -]\d{4}(?![\w-])/g },
  { type: 'PHONE', re: /\b(?:hotline|helpline|contact|reach)\b[^\n:]{0,30}:[ \t]*(\+?\(?\d[\d ().-]{6,16}\d)/gi, ok: (s) => digitsBetween(7, 15)(s) && notDate(s) },
  { type: 'PHONE', re: /(?<![\w.-])[6-9]\d{4}[ -]?\d{5}(?![\w-]|\.\d)/g }, // India mobile
  { type: 'PHONE', re: /(?<![\w.,/-])0\d{1,4}[ -]\d{3,4}[ -]?\d{3,4}(?![\w-]|[.,]\d)/g, ok: digitsBetween(9, 13) },
  { type: 'PHONE', re: /(?:\b(?:phone|mobile|mob|tel|telephone|whatsapp|fax|cell|ph|contact(?: no\.?| number))|\b(?:call|reach|ring|text)(?: me| us| him| her)? (?:on|at))\b(?:[ \t]*(?:no\.?|number|#))?[ \t]*(?:is|:|=|#|-)?[ \t]*(\+?\(?\d[\d ().-]{5,16}\d)/gi, ok: (s) => digitsBetween(7, 15)(s) && notDate(s) },

  // Addresses
  { type: 'ADDRESS', re: new RegExp(`(?<![\\w.])(?:(?:No\\.?|#)[ \\t]*)?\\d{1,5}[A-Za-z]?(?:[/-]\\d{1,4})?,?[ \\t]+(?:(?:\\d{1,3}(?:st|nd|rd|th)|[A-Z][\\w'.-]*)[ \\t]+){0,4}?${STREET}\\b${AREA}{0,4}${POSTCODE_TAIL}`, 'g') },
  { type: 'ADDRESS', re: new RegExp(`\\b(?:Flat|House|Villa|Plot|Door|Apartment|Apt\\.?|Unit|Suite|H\\.? ?No\\.?|D\\.? ?No\\.?)[ \\t]*(?:No\\.?[ \\t]*|#[ \\t]*)?[A-Z]?-?\\d+[\\w/-]*${AREA}{1,6}${POSTCODE_TAIL}`, 'g') },
  { type: 'ADDRESS', re: new RegExp(`\\b\\d{1,3}(?:st|nd|rd|th)[ \\t]+(?:Cross|Main|Block|Phase|Stage|Sector)\\b(?:[ \\t]+Road)?${AREA}{0,4}${POSTCODE_TAIL}`, 'g') },
  { type: 'ADDRESS', re: /(?<!(?:email|e-mail|ip|mac|web|wallet) )(?:\b(?:home |office |postal |delivery |shipping |billing )?(?:address|addr|endere\u00e7o|direcci\u00f3n|adresse)[ \t]*(?::|is)|\b(?:lives?|living|residing|resides) at|\b(?:ship|bill|deliver) to:)[ \t]*([^\n"]{6,120}?)(?=\.?[ \t]*(?:$|\n|")|\. [A-Z])/gim, ok: (s) => /\d|,/.test(s) },
  { type: 'ADDRESS', re: /\b\d{1,4}(?:[ \t]*(?:bis|ter))?,?[ \t]+(?:rue|avenue|boulevard|chemin|place|all[ée]e|impasse|quai|cours)[ \t]+(?:(?:de la|de l['’]|des|du|de)[ \t]*)?\p{Lu}[^\n,.]{1,40}(?:,[ \t]*\d{5}[ \t]+\p{Lu}[\p{L}-]+)?/gu },
  { type: 'ADDRESS', re: /(?<![\p{L}])\p{Lu}[\p{L}-]*(?:stra(?:ß|ss)e|str\.|weg|gasse|platz|allee|damm)[ \t]+\d{1,4}[a-z]?(?![\p{L}\d])(?:,[ \t]*\d{5}[ \t]+\p{Lu}[\p{L}-]+)?/gu },
  { type: 'ADDRESS', re: /(?<![\w.])\d{1,5}[ \t]+(?:[a-z]+[ \t]+){1,3}(?:st|rd|ave|ct|ln|dr|blvd)\b\.?[ \t]+(?:unit|apt|#)[ \t]*\w+/g },
  { type: 'ADDRESS', re: /〒[ \t]*\d{3}-\d{4}[^\n。]*?(?=です|。|\n|$)/g },
  { type: 'ADDRESS', re: /(?:서울|부산|대구|인천|광주|대전|울산|세종|경기)(?:특별시|광역시|특별자치시|도)?[ \t]+[^\n.]{2,50}?\d+호/g },
  { type: 'ADDRESS', re: /[\u4e00-\u9fff]{2,8}(?:市|区)[\u4e00-\u9fff\d]{0,12}(?:路|街|道)\d+号(?:\d+号楼)?(?:\d+(?:单元|室))*/g },
  { type: 'ADDRESS', re: /\bP\.? ?O\.? Box[ \t]+\d+/gi },
  { type: 'ADDRESS', re: /\b(?:plot|flat|house|door|apartment|unit|suite)[ \t]+(?:no\.?[ \t]*)?\d+[\w/-]*[ \t,]+(?:[\p{L}\d'-]+[ \t]+){0,4}?(?:road|street|way|lane|avenue|layout|nagar|colony)\b(?:[ \t]+\p{L}+)?(?:[ \t]+(?:phase|sector|block|stage)[ \t]+\w+)?(?:[ \t]+\p{Ll}+(?![\p{L}]))?/giu },
  { type: 'ADDRESS', re: /\b(?:Rua|Avenida|Calle|Carrera|Rue|Via|Strada)[ \t]+[^\n]{2,60}?\d(?:[^\n.!?]|\.(?![ \t]+\p{Lu}|[ \t]*$)|(?<=\b(?:bl|ap|nr|sc|et|no|apt|av))\.){0,80}/gmu },
  { type: 'ADDRESS', re: /(?<![\w-])\d{1,4}(?:-\d{1,4}){1,3}[ \t]+[A-Z][\w-]+(?:,[ \t]*[A-Z][\w-]+)*?,[ \t]*(?:[A-Z][\w]+-(?:ku|shi)|Tokyo|Osaka|Kyoto|Yokohama)(?:,[ \t]*[A-Z][\w-]+)*(?:[ \t]+\d{3}-\d{4})?/g },
  { type: 'ADDRESS', re: new RegExp(`(?:\\b[A-Z][a-z]+(?:[ \\t][A-Z][a-z]+)?,[ \\t]*)?(?<=, ?|, [A-Z][a-z]+ )\\b${STATES}[ \\t]+\\d{5}(?:-\\d{4})?\\b`, 'g') },
  { type: 'ADDRESS', re: new RegExp(`\\b${CITIES}[ \\t,–-]*\\d{3} ?\\d{3}\\b`, 'g') },
  { type: 'ADDRESS', re: /\b(?:pin ?code|pin|zip(?: code)?|postal code|post ?code)[ \t]*(?::|is|-)?[ \t]*(\d{5,6}(?:-\d{4})?)\b/gi },
  { type: 'ADDRESS', re: /\b(?:GIR ?0AA|[A-PR-UWYZ](?:\d{1,2}|[A-HK-Y]\d{1,2}|\d[A-HJKPSTUW]|[A-HK-Y]\d[ABEHMNPRV-Y]) ?\d[ABD-HJLNP-UW-Z]{2})\b/g }, // UK
  { type: 'ADDRESS', re: /\b[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z] ?\d[ABCEGHJ-NPRSTV-Z]\d\b/g }, // Canada
  { type: 'ADDRESS', re: /(?<![\d.])-?\d{1,2}\.\d{4,},[ \t]*-?\d{1,3}\.\d{4,}(?![\d.])/g },

  // Accounts, machines and vehicles
  { type: 'USER', re: /(?<=(?:[A-Za-z]:[\\/]{1,2}Users[\\/]{1,2}|\/home\/|\/Users\/))(?!(?:Public|Default|Shared|All Users)\b)[^\\/\s"'<>:|?*]+/g },
  { type: 'USER', re: /\b(?:username|user[_ ]name|user[_ ]?id|login|user)["']?[ \t]*[:=][ \t]*["']?([^\s"',;(){}]{3,40})/gi, ok: (s) => !PLACEHOLDER.test(s) && !/^(?:password|username|user|pass)$|^(?:var|local|module|env|process|config|self|this|req)\./i.test(s) },
  { type: 'USER', re: /(?<![\w@./:-])@(?!(?:media|import|param|override|return|returns|types|deprecated|keyframes|font|supports|apply|tailwind|layer|charset|page|namespace|see|throws|example|since|author|description|todo|here|everyone|channel|property|staticmethod|classmethod|dataclass|click|Override|Test|Entity|Autowired|Bean|Component|Injectable)\b)[A-Za-z_][A-Za-z0-9_]{2,29}(?:[.-][A-Za-z0-9_]+){0,3}(?![\w/(-]|\.\w)/g },
  { type: 'USER', re: /\b(?:handle|gamertag|discord|github|gitlab|twitter|telegram|skype)(?:[ \t]+(?:handle|username|id|name))?[ \t]+is[ \t]+([\w.#-]{3,40})/gi },
  { type: 'USER', re: /(?<![\w.])[A-Za-z][\w.]{1,31}#\d{4}(?![\w])/g },
  { type: 'USER', re: /\b(?:usermod|useradd|userdel|adduser|deluser)\b[^\n#;&|]*?[ \t]([a-z_][a-z0-9_.-]{2,31})(?=[ \t]*(?:$|#|;|&|\|))/gm },
  { type: 'USER', re: /(?<![\w\\:])[A-Z][A-Z0-9-]{1,14}\\([a-z][a-z0-9_.-]{2,31})(?![\w\\])/g },
  { type: 'USER', re: /(?:[A-Za-z]_USER|\bAccountName)[ \t]*=[ \t]*["']?([^\s"';]{3,40})/g, ok: (s) => !PLACEHOLDER.test(s) },
  { type: 'USER', re: /\b(?:password|publickey) for (?:invalid user )?([a-z][\w.-]+) from\b/g },
  { type: 'USER', re: /\bassigned to ([a-z]+\.[a-z]+)\b/g },
  { type: 'USER', re: /\b[Uu]ser[ \t]+([a-z]+(?:\d+|_)[a-z0-9_]*)\b/g },
  { type: 'USER', re: /(?<![\d.])(?:\d{1,3}\.){3}\d{1,3} - ([a-z][\w.-]+) \[/g },
  { type: 'USER', re: /\b(?:login|username|user ?id)(?: there)? is ([a-z][\w.-]{2,30}\b)/g, ok: (s) => /[\d._-]/.test(s) || s.length >= 5 },
  { type: 'HOST', re: /\d{2}:\d{2}:\d{2}\S*[ \t]+([a-z][\w-]*\d[\w-]*)[ \t]+[\w-]+\[\d+\]:/g },
  { type: 'HOST', re: /\b(?:LAPTOP|DESKTOP|WKS|NB)-[A-Z0-9-]{3,}\b/g },
  { type: 'DEVICE', re: /\b[Ss]erial[ \t]+([A-Z0-9]{8,20})\b/g, ok: hasDigits(2) },
  { type: 'HOST', re: /(?<![\w.@-])(?:[a-z0-9-]+\.)*[a-z0-9-]*(?:internal|intranet|corp)[a-z0-9-]*(?:\.[a-z0-9-]+)*\.(?:com|net|org|io|co|in|eu|de|uk|ai|dev|cloud)(?![\w-]|\.\w)/gi },
  { type: 'HOST', re: /(?<![\w.@-])(?:k8s|db|sql|vpn|jenkins|gitlab|bastion|staging|prod|uat|srv|node)(?=[\w-]*[-\d])[\w-]*(?:\.[\w-]+)+\.[a-z]{2,}(?![\w-]|\.\w)/g },
  { type: 'HOST', re: /(?:[A-Za-z]_HOST|\bHOSTNAME)[ \t]*=[ \t]*["']?([A-Za-z0-9.-]{4,})/g, ok: (s) => !/^(localhost|127\.|0\.0\.0\.0)/.test(s) },
  { type: 'HOST', re: /(?<![\w-])(?:SQL|DB|SRV|PROD|UAT|WEB|APP)[A-Z0-9]*(?:-[A-Z0-9]+)*-\d{1,3}(?![\w-])/g },
  { type: 'HOST', re: /(?<![\w.@-])(?:[a-z0-9-]+\.)+(?:internal|local|corp|lan|intranet)(?![\w-]|\.\w)/gi },
  { type: 'HOST', re: /\b(?:ssh|sftp)[ \t]+(?:-\w+[ \t]+(?:\S+[ \t]+)?)?([\w.-]+@[\w.-]+)/g },
  { type: 'IP', re: /\b(?:cidr|subnet|network)[ \t]*(?:is|:|=)?[ \t]*((?:\d{1,3}\.){3}\d{1,3}\/(?:[0-9]|[12]\d|3[0-2]))\b/gi },
  { type: 'IP', re: /(?<![\w.])(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)(?![\w]|\.\d)(?!(?<=\.0)\/\d)/g, ok: publicIp },
  { type: 'IP', re: /(?<![\w:])(?:(?:[0-9a-f]{1,4}:){7}[0-9a-f]{1,4}|(?:[0-9a-f]{1,4}:){1,6}:(?:[0-9a-f]{1,4}(?::[0-9a-f]{1,4}){0,5})?)(?![\w:])/gi, ok: publicIp },
  { type: 'DEVICE', re: /(?<![\w:-])(?:[0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}(?![\w:-])/g },
  { type: 'DEVICE', re: /\b(?:imei|serial(?: no\.?| number)?|device[_ ]?id|machine[_ ]?id)["']?[ \t]*(?::|=|#|is)[ \t]*["']?([A-Z0-9-]{6,40})/gi, ok: hasDigits(3) },
  { type: 'DEVICE', re: /\b(?:tenant|subscription|client|account|session|user)[_ -]?id["']?[ \t]*(?::|=|is)[ \t]*["']?([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/gi },
  { type: 'VEHICLE', re: /\b(?:AN|AP|AR|AS|BR|CH|CG|DD|DL|GA|GJ|HR|HP|JK|JH|KA|KL|LA|LD|MP|MH|MN|ML|MZ|NL|OD|OR|PB|PY|RJ|SK|TN|TS|TR|UP|UK|UA|WB)[ -]?\d{1,2}[ -]?[A-Z]{1,3}[ -]?\d{4}\b/g },
  { type: 'VEHICLE', re: /\b(?:vin|chassis(?: no\.?| number)?)[ \t]*(?::|=|#|is)?[ \t]*([A-HJ-NPR-Z0-9]{17})\b/gi, ok: vin },
  { type: 'VEHICLE', re: /\b[A-HJ-NPR-Z0-9]{17}\b/g, ok: (s) => vin(s) && /[A-Z]/.test(s) && /\d/.test(s) },
  { type: 'DEVICE', re: /\b(?:imei|meid)[ \t]*(?::|=|#|is)?[ \t]*(\d{15})\b/gi, ok: luhnOk },
  { type: 'DEVICE', re: /\b(?:imsi|iccid)[ \t]*(?::|=|#|is)?[ \t]*(\d{15,20})\b/gi },
  { type: 'ID', re: /\b(?:INV|PO)-\d{3,}\b/g },
  { type: 'HEALTH', re: /\b(?:npi|national provider)(?:[ \t]*(?:no\.?|number|id))?[ \t]*(?:is|:|=|-)?[ \t]*(\d{10})\b/gi, ok: npi },
  { type: 'HEALTH', re: /\b(?:dea)(?:[ \t]*(?:no\.?|number))?[ \t]*(?:is|:|=|-)?[ \t]*([A-Z]{2}\d{7})\b/gi },
  { type: 'HEALTH', re: /\b(?:icd-?10|diagnosis code)[ \t]*(?:is|:|=)?[ \t]*([A-TV-Z]\d{2}(?:\.\d{1,4})?)\b/gi },
  { type: 'HEALTH', re: /\b(?:cpt|procedure code)[ \t]*(?:is|:|=)?[ \t]*(\d{5})\b/gi },
  { type: 'HEALTH', re: /\b(?:ndc|national drug code)[ \t]*(?:is|:|=)?[ \t]*(\d{4,5}-\d{3,4}-\d{1,2})\b/gi },
  { type: 'HEALTH', re: /\b\d{5}-\d{4}-\d{2}\b/g },
  { type: 'HEALTH', re: /\b(?:admitted|discharged|admission date|discharge date)[ \t]*(?:on|:)?[ \t]*(\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}|\d{4}-\d{2}-\d{2})\b/gi },
  { type: 'HEALTH', re: /\b(?:aged[ \t]+(?:9\d|1[01]\d)|(?:9\d|1[01]\d)[ -]years?[ -]old)\b/gi },
  { type: 'VEHICLE', re: /\b(?:license plate|number plate|plate(?: no\.?| number)?|vehicle(?: no\.?| number| registration)?)[ \t]*(?::|=|#|is)[ \t]*([A-Z0-9][A-Z0-9 -]{3,11}[A-Z0-9])\b/gi, ok: hasDigits(2) },

  // Company names, by their legal or trade ending
  { type: 'ORG', re: /(?<![\w&])(?:\p{Lu}[\p{L}\p{N}&'’.-]*[ \t]+(?:(?:&|and|of|do|da|de|dos|das|und|y)[ \t]+)?){1,5}?(?:Energy Services\b|Pvt\.?[ \t]*Ltd\b\.?|Private Limited\b|P(?:ty|te)\.?[ \t]*Ltd\b\.?|Ltd\b\.?|K\.K\.|Sdn\.?[ \t]*Bhd\b|Limited\b|LLC\b|LLP\b|Inc\b\.?|Incorporated\b|Corp\b\.?|Corporation\b|GmbH\b|PLC\b|plc\b|B\.V\.|S\.A\.|Technologies\b|Solutions\b|Consulting\b|Enterprises\b|Industries\b|Associates\b|Holdings\b|Ventures\b|Hospital\b|Clinic\b|Logistics\b|Robotics\b|Softworks\b|Softwares?\b|Infotech\b|Media\b|Trading\b|Imports\b|Exports\b|Freight\b|Castings\b|Motors\b|Pharma\b|Textiles\b|Builders\b|Constructions\b|Realty\b|Studios\b|Analytics\b|Chemicals\b|Biotech\b|Biosciences\b|Laboratories\b|Lettings\b|(?:&|and) (?:Sons|Partners|Co)\b|SARL\b|Ltda\b\.?|SpA\b|(?<=\p{Ll}[ \t])(?:AG|AS|NV|Oy)(?![\p{L}\p{N}])|FZE\b|FZC\b|Co\.)(?:,?[ \t]+(?:Pvt\.?[ \t]*Ltd\b\.?|Private Limited\b|Limited\b|Ltd\b\.?|LLC\b|Inc\b\.?|FZE\b|FZC\b))?/gu, ok: named },
  { type: 'ORG', re: /(?<![\p{L}])\p{Lu}[\p{L}-]*(?:[ \t]+(?:&[ \t]+)?\p{Lu}[\p{L}-]*){0,3}[ \t]+(?:Partners|Dynamics|Labs|Electronics|Circuits|Components|Systems|Networks|Insurance)(?![\p{L}])/gu, ok: (s) => named(s) && s.includes('&') },
  { type: 'ORG', re: /(?:\b(?:client|customer|vendor|supplier|acquire|call with|meeting with|(?:startup|company|firm) called|CEO|CTO|CFO|Founder|Director|Manager|Lead|Engineer)[,:|]?[ \t]+(?:(?:at|of)[ \t]+)?)((?:\p{Lu}[\p{L}&-]*[ \t]+){1,3}(?:Partners|Dynamics|Labs|Electronics|Circuits|Components|Systems|Networks|Insurance|Foods|Group)\b)/gu, ok: named },
  { type: 'ORG', re: /[\u4e00-\u9fff]{4,16}?有限公司/g },
];

const ABOUT_PAY = /\b(?:base (?:pay|salary|goes)|pay (?:cut|rise|raise)|sal[aá]rio|sueldo|salaire|zarobki|verdient|Gehalt|salary|salaries|ctc|compensation|annual comp|payslip|payroll|wages?|bonus|stipend|take[- ]home|(?:net|gross) pay|I (?:make|earn)|LPA)\b/i;
const MONEY = /(?<![\w.,])\d{1,3}(?:[. ]\d{3})+(?:,\d{2})?[ \t]?(?:€|zł|CHF)|R\$[ \t]?\d[\d.]*(?:,\d{2})?|(?:[$\u20ac\u00a3\u00a5\u20b9\u20a6]|\b(?:Rs\.?|INR|USD|EUR|GBP|AED|SGD|CAD|AUD|NGN|KES|ZAR|BRL|JPY))[ \t]?\d[\d,]*(?:\.\d+)?(?:[ \t]?(?:k|lakhs?|lacs?|crores?|cr|million|mn|m)\b)?/g;

export function patternFinds(text: string): Find[] {
  const finds: Find[] = [];
  if (ABOUT_PAY.test(text)) {
    for (const m of text.matchAll(MONEY)) finds.push({ start: m.index, end: m.index + m[0].length, type: 'SALARY', value: m[0] });
  }
  for (const { type, re, ok } of [...RULES, ...HEALTH_RULES]) {
    const flags = re.flags.includes('d') ? re.flags : `${re.flags}d`;
    for (const match of text.matchAll(new RegExp(re.source, flags))) {
      const [start, end] = match.indices![match[1] === undefined ? 0 : 1]!;
      // Sentence punctuation is not part of a value.
      let stop = end;
      while (stop > start && /[.,;:\s]/.test(text[stop - 1]) && !(type === 'ORG' && text[stop - 1] === '.')) stop--;
      const value = text.slice(start, stop);
      if (value && (!ok || ok(value))) finds.push({ start, end: stop, type, value });
    }
  }
  return finds;
}
