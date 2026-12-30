/**
 * Bộ mã hoá mã vạch 1D tự viết: EAN-13, EAN-8, UPC-A, Code 128 (tự chọn bộ B/C), Code 39.
 * Kết quả là dãy "module" (true = vạch đen, false = khoảng trắng) cùng vị trí chữ hiển thị.
 */

export type Symbology = 'ean13' | 'ean8' | 'upca' | 'code128' | 'code39';

export interface TextPart {
  text: string;
  /** Vị trí tâm chữ theo đơn vị module (tính từ đầu mã, chưa gồm vùng trống). */
  x: number;
}

export interface Encoded {
  modules: boolean[];
  /** Module thuộc vạch bảo vệ (kéo dài xuống dưới) — chỉ EAN/UPC. */
  guards: boolean[];
  text: TextPart[];
  /** Vùng trống bắt buộc hai bên (module). */
  quiet: [number, number];
  /** Giá trị đầy đủ đã mã hoá (kèm số kiểm tra nếu có). */
  value: string;
}

export type BarcodeErrorCode =
  | 'empty'
  | 'digitsOnly'
  | 'length'
  | 'checkDigit'
  | 'charset';

export class BarcodeError extends Error {
  constructor(
    public code: BarcodeErrorCode,
    public detail: Record<string, string | number> = {},
  ) {
    super(code);
  }
}

// ───────────── EAN / UPC ─────────────

const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const R = L.map((p) => [...p].map((c) => (c === '1' ? '0' : '1')).join(''));
const G = R.map((p) => [...p].reverse().join(''));
/** Thứ tự L/G của 6 chữ số bên trái theo chữ số đầu tiên của EAN-13. */
const PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
export const EAN_TABLES = { L, G, R, PARITY };

/** Số kiểm tra GS1 (EAN-8/13, UPC-A): trọng số 3,1,3,1… tính từ phải sang. */
export function gs1CheckDigit(body: string): number {
  let sum = 0;
  for (let i = 0; i < body.length; i++) {
    const d = Number(body[body.length - 1 - i]);
    sum += i % 2 === 0 ? d * 3 : d;
  }
  return (10 - (sum % 10)) % 10;
}

/** Chuẩn hoá & kiểm tra mã GS1: nhận `len-1` chữ số (tự thêm số kiểm tra) hoặc `len` chữ số (kiểm tra). */
export function normalizeGs1(input: string, len: number): string {
  const s = input.replace(/[\s-]/g, '');
  if (!s) throw new BarcodeError('empty');
  if (!/^\d+$/.test(s)) throw new BarcodeError('digitsOnly');
  if (s.length === len - 1) return s + gs1CheckDigit(s);
  if (s.length !== len) throw new BarcodeError('length', { a: len - 1, b: len });
  const expected = gs1CheckDigit(s.slice(0, -1));
  if (Number(s[len - 1]) !== expected) throw new BarcodeError('checkDigit', { expected, got: s[len - 1]! });
  return s;
}

const bits = (s: string) => [...s].map((c) => c === '1');

function eanBuild(groups: { pattern: string; guard: boolean }[]): { modules: boolean[]; guards: boolean[] } {
  const modules: boolean[] = [];
  const guards: boolean[] = [];
  for (const g of groups) {
    for (const b of bits(g.pattern)) {
      modules.push(b);
      guards.push(g.guard);
    }
  }
  return { modules, guards };
}

export function encodeEan13(input: string): Encoded {
  const v = normalizeGs1(input, 13);
  const first = Number(v[0]);
  const parity = PARITY[first]!;
  const groups = [{ pattern: '101', guard: true }];
  for (let i = 1; i <= 6; i++) {
    const d = Number(v[i]);
    groups.push({ pattern: parity[i - 1] === 'L' ? L[d]! : G[d]!, guard: false });
  }
  groups.push({ pattern: '01010', guard: true });
  for (let i = 7; i <= 12; i++) groups.push({ pattern: R[Number(v[i])]!, guard: false });
  groups.push({ pattern: '101', guard: true });
  const { modules, guards } = eanBuild(groups);
  return {
    modules,
    guards,
    value: v,
    quiet: [11, 7],
    text: [
      { text: v[0]!, x: -6 },
      { text: v.slice(1, 7), x: 3 + 21 },
      { text: v.slice(7), x: 50 + 21 },
    ],
  };
}

export function encodeEan8(input: string): Encoded {
  const v = normalizeGs1(input, 8);
  const groups = [{ pattern: '101', guard: true }];
  for (let i = 0; i < 4; i++) groups.push({ pattern: L[Number(v[i])]!, guard: false });
  groups.push({ pattern: '01010', guard: true });
  for (let i = 4; i < 8; i++) groups.push({ pattern: R[Number(v[i])]!, guard: false });
  groups.push({ pattern: '101', guard: true });
  const { modules, guards } = eanBuild(groups);
  return {
    modules,
    guards,
    value: v,
    quiet: [7, 7],
    text: [
      { text: v.slice(0, 4), x: 3 + 14 },
      { text: v.slice(4), x: 36 + 14 },
    ],
  };
}

export function encodeUpcA(input: string): Encoded {
  const v = normalizeGs1(input, 12);
  const groups = [{ pattern: '101', guard: true }];
  // Chữ số đầu và cuối của UPC-A cũng có vạch dài như vạch bảo vệ.
  for (let i = 0; i < 6; i++) groups.push({ pattern: L[Number(v[i])]!, guard: i === 0 });
  groups.push({ pattern: '01010', guard: true });
  for (let i = 6; i < 12; i++) groups.push({ pattern: R[Number(v[i])]!, guard: i === 11 });
  groups.push({ pattern: '101', guard: true });
  const { modules, guards } = eanBuild(groups);
  return {
    modules,
    guards,
    value: v,
    quiet: [9, 9],
    text: [
      { text: v[0]!, x: -5 },
      { text: v.slice(1, 6), x: 10 + 17.5 },
      { text: v.slice(6, 11), x: 50 + 17.5 },
      { text: v[11]!, x: 95 + 5 },
    ],
  };
}

// ───────────── Code 128 ─────────────

/** Độ rộng vạch/khoảng (b s b s b s) của 107 ký hiệu Code 128; 106 = Stop (7 phần tử). */
export const C128 = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
  '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
  '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
  '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
  '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
  '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
  '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
  '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
  '114131', '311141', '411131', '211412', '211214', '211232', '2331112',
];
const START_B = 104;
const START_C = 105;
const TO_C = 99;
const TO_B = 100;
const STOP = 106;

/** Chuỗi giá trị ký hiệu Code 128 (gồm Start, dữ liệu, số kiểm tra, Stop). */
export function code128Values(input: string): number[] {
  if (!input) throw new BarcodeError('empty');
  for (const ch of input) {
    const c = ch.codePointAt(0)!;
    if (c < 32 || c > 126) throw new BarcodeError('charset', { c: ch });
  }
  const s = input;
  const n = s.length;
  const runAt = (i: number) => {
    let j = i;
    while (j < n && s.charCodeAt(j) >= 48 && s.charCodeAt(j) <= 57) j++;
    return j - i;
  };
  const vals: number[] = [];
  let cur: 'B' | 'C' | null = null;
  let i = 0;
  while (i < n) {
    const r = runAt(i);
    if (cur === 'C') {
      if (r >= 2) {
        vals.push(Number(s.slice(i, i + 2)));
        i += 2;
      } else {
        vals.push(TO_B);
        cur = 'B';
      }
      continue;
    }
    const toEnd = r === n - i;
    // Bộ C (2 chữ số/ký hiệu) chỉ đáng dùng khi chuỗi số đủ dài: ≥4 ở đầu/cuối, ≥6 ở giữa.
    const wantC =
      (cur === null && toEnd && r >= 2 && r % 2 === 0) || (r >= 4 && (cur === null || toEnd)) || r >= 6;
    if (wantC) {
      if (r % 2 === 1) {
        if (cur === null) {
          vals.push(START_B);
          cur = 'B';
        }
        vals.push(s.charCodeAt(i) - 32);
        i++;
      }
      vals.push(cur === null ? START_C : TO_C);
      cur = 'C';
      continue;
    }
    if (cur === null) {
      vals.push(START_B);
      cur = 'B';
    }
    vals.push(s.charCodeAt(i) - 32);
    i++;
  }
  let sum = vals[0]!;
  for (let k = 1; k < vals.length; k++) sum += vals[k]! * k;
  vals.push(sum % 103, STOP);
  return vals;
}

function widthsToModules(widths: string, startBar = true): boolean[] {
  const out: boolean[] = [];
  let bar = startBar;
  for (const w of widths) {
    for (let k = 0; k < Number(w); k++) out.push(bar);
    bar = !bar;
  }
  return out;
}

export function encodeCode128(input: string): Encoded {
  const vals = code128Values(input);
  const modules = vals.flatMap((v) => widthsToModules(C128[v]!));
  return {
    modules,
    guards: modules.map(() => false),
    value: input,
    quiet: [10, 10],
    text: [{ text: input, x: modules.length / 2 }],
  };
}

// ───────────── Code 39 ─────────────

export const C39_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%';
/** 9 phần tử (b s b s b s b s b), n = hẹp, w = rộng. */
export const C39: Record<string, string> = {
  '0': 'nnnwwnwnn', '1': 'wnnwnnnnw', '2': 'nnwwnnnnw', '3': 'wnwwnnnnn', '4': 'nnnwwnnnw',
  '5': 'wnnwwnnnn', '6': 'nnwwwnnnn', '7': 'nnnwnnwnw', '8': 'wnnwnnwnn', '9': 'nnwwnnwnn',
  A: 'wnnnnwnnw', B: 'nnwnnwnnw', C: 'wnwnnwnnn', D: 'nnnnwwnnw', E: 'wnnnwwnnn',
  F: 'nnwnwwnnn', G: 'nnnnnwwnw', H: 'wnnnnwwnn', I: 'nnwnnwwnn', J: 'nnnnwwwnn',
  K: 'wnnnnnnww', L: 'nnwnnnnww', M: 'wnwnnnnwn', N: 'nnnnwnnww', O: 'wnnnwnnwn',
  P: 'nnwnwnnwn', Q: 'nnnnnnwww', R: 'wnnnnnwwn', S: 'nnwnnnwwn', T: 'nnnnwnwwn',
  U: 'wwnnnnnnw', V: 'nwwnnnnnw', W: 'wwwnnnnnn', X: 'nwnnwnnnw', Y: 'wwnnwnnnn',
  Z: 'nwwnwnnnn', '-': 'nwnnnnwnw', '.': 'wwnnnnwnn', ' ': 'nwwnnnwnn', '*': 'nwnnwnwnn',
  $: 'nwnwnwnnn', '/': 'nwnwnnnwn', '+': 'nwnnnwnwn', '%': 'nnnwnwnwn',
};
/** Tỷ lệ vạch rộng / hẹp. */
export const C39_RATIO = 3;

export function code39CheckChar(data: string): string {
  let sum = 0;
  for (const ch of data) sum += C39_CHARS.indexOf(ch);
  return C39_CHARS[sum % 43]!;
}

export function normalizeCode39(input: string): string {
  const s = input.toUpperCase();
  if (!s) throw new BarcodeError('empty');
  for (const ch of s) if (!C39_CHARS.includes(ch)) throw new BarcodeError('charset', { c: ch });
  return s;
}

export function encodeCode39(input: string, withCheck = false): Encoded {
  const data = normalizeCode39(input);
  const full = withCheck ? data + code39CheckChar(data) : data;
  const chars = `*${full}*`;
  const modules: boolean[] = [];
  [...chars].forEach((ch, idx) => {
    if (idx > 0) modules.push(false); // khoảng cách giữa các ký tự = 1 phần tử hẹp
    const p = C39[ch]!;
    [...p].forEach((w, k) => {
      for (let j = 0; j < (w === 'w' ? C39_RATIO : 1); j++) modules.push(k % 2 === 0);
    });
  });
  return {
    modules,
    guards: modules.map(() => false),
    value: full,
    quiet: [10, 10],
    text: [{ text: `*${full}*`, x: modules.length / 2 }],
  };
}

export function encode(sym: Symbology, input: string, opts: { code39Check?: boolean } = {}): Encoded {
  const s = sym === 'code128' || sym === 'code39' ? input : input.trim();
  switch (sym) {
    case 'ean13':
      return encodeEan13(s);
    case 'ean8':
      return encodeEan8(s);
    case 'upca':
      return encodeUpcA(s);
    case 'code128':
      return encodeCode128(s);
    case 'code39':
      return encodeCode39(s.trim(), opts.code39Check);
  }
}

// ───────────── Bố cục vẽ (dùng chung cho SVG, canvas) ─────────────

export interface LayoutOpts {
  /** Độ rộng 1 module (px). */
  moduleWidth: number;
  /** Chiều cao vạch (px). */
  height: number;
  showText: boolean;
  fontSize: number;
}

export interface Layout {
  width: number;
  height: number;
  rects: { x: number; y: number; w: number; h: number }[];
  texts: { x: number; y: number; text: string }[];
  fontSize: number;
}

export function layout(enc: Encoded, o: LayoutOpts): Layout {
  const mw = o.moduleWidth;
  const left = enc.quiet[0] * mw;
  const textH = o.showText ? Math.round(o.fontSize * 1.25) : 0;
  const guardExtra = o.showText ? Math.round(o.fontSize * 0.6) : 0;
  const rects: Layout['rects'] = [];
  let i = 0;
  while (i < enc.modules.length) {
    if (!enc.modules[i]) {
      i++;
      continue;
    }
    let j = i;
    while (j < enc.modules.length && enc.modules[j] && enc.guards[j] === enc.guards[i]) j++;
    const h = o.height + (enc.guards[i] ? guardExtra : 0);
    rects.push({ x: left + i * mw, y: 0, w: (j - i) * mw, h });
    i = j;
  }
  const width = (enc.quiet[0] + enc.modules.length + enc.quiet[1]) * mw;
  const texts = o.showText ? enc.text.map((t) => ({ x: left + t.x * mw, y: o.height + textH - Math.round(o.fontSize * 0.2), text: t.text })) : [];
  return { width, height: o.height + textH, rects, texts, fontSize: o.fontSize };
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const num = (n: number) => String(Math.round(n * 100) / 100);

/** Chuỗi SVG độc lập để tải về. Toàn bộ chữ được escape. */
export function layoutToSvg(l: Layout, pad = 0): string {
  const W = l.width;
  const H = l.height + pad * 2;
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${num(W)}" height="${num(H)}" viewBox="0 0 ${num(W)} ${num(H)}" shape-rendering="crispEdges">`,
    `<rect width="${num(W)}" height="${num(H)}" fill="#ffffff"/>`,
    `<g fill="#000000" transform="translate(0 ${num(pad)})">`,
    ...l.rects.map((r) => `<rect x="${num(r.x)}" y="${num(r.y)}" width="${num(r.w)}" height="${num(r.h)}"/>`),
    ...l.texts.map(
      (t) =>
        `<text x="${num(t.x)}" y="${num(t.y)}" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="${num(l.fontSize)}" text-anchor="middle">${esc(t.text)}</text>`,
    ),
    '</g></svg>',
  ];
  return parts.join('');
}
