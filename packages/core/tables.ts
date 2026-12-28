// Pasted spreadsheets: the header row says what each column holds.
import type { Find, Type } from './types';

const COLUMNS: [RegExp, Type][] = [
  [/^(?:(?:full|first|last|contact|customer|employee|patient|student)[ _]?)?name$|^(?:contact|employee|customer|patient|student)$/i, 'PERSON'],
  [/^(?:company|account|client|organi[sz]ation|employer|vendor|supplier)(?:[ _]name)?$/i, 'ORG'],
  [/^(?:salary|base|base salary|bonus|ctc|compensation|wage|net pay|gross pay)(?: ?\([^)]*\))?$/i, 'SALARY'],
  [/^(?:dob|date of birth|birth ?date)$/i, 'DOB'],
  [/^(?:owner|user|username|user[ _]?id|login)$/i, 'USER'],
  [/^(?:host|hostname|server)$/i, 'HOST'],
  [/^(?:(?:home|billing|shipping)[ _])?address$/i, 'ADDRESS'],
  [/^(?:phone|mobile|telephone|contact number)$/i, 'PHONE'],
];
const BLANK = /^(?:[-: ]*|n\/?a|none|null|tbd|unknown|not set)$/i;

/** A cell must look like what its column promises. */
function fits(type: Type, value: string): boolean {
  if (type === 'SALARY' || type === 'DOB' || type === 'PHONE') return /\d/.test(value);
  if (type === 'USER' || type === 'HOST') return !/\s/.test(value);
  if (type === 'PERSON') return /^\p{L}[\p{L}\p{M}'’.-]*(?: \p{L}[\p{L}\p{M}'’.-]*){0,4}$/u.test(value);
  return true;
}

export function tableFinds(text: string): Find[] {
  const finds: Find[] = [];
  let columns: (Type | undefined)[] | undefined;
  let mark = '';
  let at = 0;
  for (const line of text.split('\n')) {
    const row = line.replace(/\r$/, '');
    const cells = columns && row.split(mark);
    if (cells && cells.length === columns!.length) {
      let offset = at;
      cells.forEach((cell, i) => {
        const value = cell.trim();
        const type = columns![i];
        if (type && value.length <= 80 && !BLANK.test(value) && fits(type, value)) {
          const start = offset + cell.indexOf(value);
          finds.push({ start, end: start + value.length, type, value });
        }
        offset += cell.length + mark.length;
      });
    } else {
      columns = undefined;
      for (const m of ['\t', '|', ',', ';']) {
        const names = row.split(m).map((c) => c.trim());
        if (names.length < 2 || names.some((c) => c.length > 30)) continue;
        const types = names.map((c) => COLUMNS.find(([re]) => re.test(c))?.[1]);
        // Commas are common in prose, so they need two known columns.
        if (types.filter(Boolean).length < (m === '\t' || m === '|' ? 1 : 2)) continue;
        columns = types;
        mark = m;
        break;
      }
    }
    at += line.length + 1;
  }
  return finds;
}
