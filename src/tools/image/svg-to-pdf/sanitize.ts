/**
 * Làm sạch SVG người dùng TRƯỚC khi chuyển sang PDF (svg2pdf.js đọc cây DOM của SVG).
 *
 * SVG là dữ liệu không tin cậy. Ở đây SVG chỉ được phân tích bằng DOMParser thành một tài liệu XML
 * "trơ" (không gắn vào trang, script không chạy), rồi:
 *  - Xoá phần tử nguy hiểm/không cần: script, foreignObject (có thể chứa HTML), iframe/object/embed,
 *    audio/video, mọi hoạt ảnh (animate/set… có thể đổi href), style (đã gộp vào thuộc tính), phần tử
 *    không thuộc namespace SVG, chỉ thị xử lý (<?xml-stylesheet?>).
 *  - Xoá thuộc tính on* (sự kiện), href/xlink:href trỏ ra ngoài (chỉ giữ "#id" nội bộ và ảnh nhúng
 *    data:image/png|jpeg;base64 cho <image>), mọi giá trị url(...) không phải "#id".
 *  - Gộp CSS trong <style> và thuộc tính style="" thành thuộc tính trình bày (fill, stroke…) theo đúng
 *    thứ tự ưu tiên CSS, chỉ với danh sách thuộc tính cho phép → không còn @import, url() ra ngoài.
 * Kết quả: svg2pdf.js không có lý do tải bất cứ gì từ mạng, và không có mã nào được chạy.
 *
 * Mã chỉ dùng API DOM cơ bản (childNodes, attributes, getAttribute…) để test được bằng @xmldom/xmldom.
 */

export const SVG_NS = 'http://www.w3.org/2000/svg';

export class SvgError extends Error {
  constructor(public code: 'invalid' | 'notSvg') {
    super(code);
  }
}

const BLOCKED = new Set([
  'script',
  'foreignObject',
  'iframe',
  'object',
  'embed',
  'audio',
  'video',
  'canvas',
  'animate',
  'animateMotion',
  'animateTransform',
  'animateColor',
  'set',
  'discard',
  'handler',
  'listener',
  'style',
  'link',
]);

/** Thuộc tính trình bày được phép lấy từ CSS. */
const PRESENTATION = new Set([
  'fill',
  'fill-opacity',
  'fill-rule',
  'stroke',
  'stroke-width',
  'stroke-opacity',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-miterlimit',
  'stroke-dasharray',
  'stroke-dashoffset',
  'opacity',
  'display',
  'visibility',
  'color',
  'font-family',
  'font-size',
  'font-weight',
  'font-style',
  'font-variant',
  'text-anchor',
  'text-transform',
  'dominant-baseline',
  'alignment-baseline',
  'letter-spacing',
  'word-spacing',
  'white-space',
  'clip-path',
  'clip-rule',
  'stop-color',
  'stop-opacity',
  'marker-start',
  'marker-mid',
  'marker-end',
]);

const IMG_DATA = /^data:image\/(png|jpe?g);base64,[a-z0-9+/=\s]*$/i;

/** Giá trị an toàn: mọi url(...) phải trỏ tới "#id" nội bộ; không có javascript:/expression(). */
export function safeValue(v: string): boolean {
  if (/javascript:|expression\s*\(|@import|\\/i.test(v)) return false;
  const re = /url\s*\(\s*(['"]?)([^)'"]*)\1\s*\)/gi;
  const urls = v.match(/url\s*\(/gi)?.length ?? 0;
  let ok = 0;
  for (let m = re.exec(v); m; m = re.exec(v)) {
    if (!(m[2] ?? '').trim().startsWith('#')) return false;
    ok++;
  }
  return ok === urls;
}

// ───────────────────────────── CSS tối giản ─────────────────────────────

interface Compound {
  /** Quan hệ với phần trước: ' ' (con cháu) hoặc '>' (con trực tiếp). */
  comb: ' ' | '>' | null;
  tag: string | null;
  ids: string[];
  classes: string[];
}

export interface CssRule {
  parts: Compound[];
  specificity: number;
  order: number;
  decls: [string, string][];
}

const IDENT = '-?[A-Za-z_][\\w-]*';
/** Bộ chọn dài hơn (VD "a b c … z") bị bỏ qua: SVG thật hầu như không dùng, chỉ làm chậm việc đối sánh. */
export const MAX_SELECTOR_PARTS = 12;
const COMPOUND_RE = new RegExp(`^(\\*|${IDENT})?((?:[.#]${IDENT})*)$`);

/** Bộ chọn đơn giản: thẻ, *, .class, #id, ghép nhau, nối bằng khoảng trắng hoặc ">". Khác → null (bỏ qua). */
export function parseSelector(sel: string): { parts: Compound[]; specificity: number } | null {
  const tokens = sel.trim().replace(/\s*>\s*/g, ' > ').split(/\s+/).filter(Boolean);
  if (!tokens.length) return null;
  const parts: Compound[] = [];
  let comb: ' ' | '>' | null = null;
  let spec = 0;
  for (const tok of tokens) {
    if (tok === '>') {
      if (!parts.length || comb === '>') return null;
      comb = '>';
      continue;
    }
    const m = COMPOUND_RE.exec(tok);
    if (!m || (!m[1] && !m[2])) return null;
    const tag = m[1] && m[1] !== '*' ? m[1] : null;
    const ids: string[] = [];
    const classes: string[] = [];
    for (const s of (m[2] ?? '').match(new RegExp(`[.#]${IDENT}`, 'g')) ?? []) {
      if (s[0] === '#') ids.push(s.slice(1));
      else classes.push(s.slice(1));
    }
    spec += ids.length * 10_000 + classes.length * 100 + (tag ? 1 : 0);
    parts.push({ comb: parts.length ? (comb ?? ' ') : null, tag, ids, classes });
    comb = null;
  }
  if (comb || parts.length > MAX_SELECTOR_PARTS) return null;
  return { parts, specificity: spec };
}

/** Khai báo "a: b; c: d" → cặp [thuộc tính, giá trị] được phép. */
export function parseDecls(body: string): [string, string][] {
  const out: [string, string][] = [];
  for (const d of body.split(';')) {
    const i = d.indexOf(':');
    if (i < 0) continue;
    const prop = d.slice(0, i).trim().toLowerCase();
    const value = d
      .slice(i + 1)
      .replace(/!\s*important\s*$/i, '')
      .trim();
    if (PRESENTATION.has(prop) && value && safeValue(value)) out.push([prop, value]);
  }
  return out;
}

/** Phân tích stylesheet: bỏ chú thích, bỏ mọi @-rule (@import, @media, @font-face…), giữ quy tắc thường. */
export function parseCss(text: string): CssRule[] {
  const s = text.replace(/\/\*[\s\S]*?\*\//g, '');
  const rules: CssRule[] = [];
  let i = 0;
  let order = 0;
  const skipBlock = (from: number) => {
    let depth = 0;
    for (let j = from; j < s.length; j++) {
      if (s[j] === '{') depth++;
      else if (s[j] === '}' && --depth === 0) return j + 1;
    }
    return s.length;
  };
  while (i < s.length) {
    while (i < s.length && /\s/.test(s[i]!)) i++;
    if (i >= s.length) break;
    if (s[i] === '@') {
      const semi = s.indexOf(';', i);
      const brace = s.indexOf('{', i);
      if (brace < 0 || (semi >= 0 && semi < brace)) i = semi < 0 ? s.length : semi + 1;
      else i = skipBlock(brace);
      continue;
    }
    const open = s.indexOf('{', i);
    if (open < 0) break;
    const end = skipBlock(open);
    const selText = s.slice(i, open);
    const body = s.slice(open + 1, end - 1);
    i = end;
    if (body.includes('{')) continue; // CSS lồng nhau: bỏ qua
    const decls = parseDecls(body);
    if (!decls.length) continue;
    for (const one of selText.split(',')) {
      const p = parseSelector(one);
      if (p) rules.push({ ...p, order: order++, decls });
    }
  }
  return rules;
}

// ───────────────────────────── đối sánh bộ chọn ─────────────────────────────

const parentEl = (el: Element): Element | null => {
  const p = el.parentNode;
  return p && p.nodeType === 1 ? (p as Element) : null;
};

function matchCompound(el: Element, c: Compound): boolean {
  if (c.tag && el.localName !== c.tag) return false;
  if (c.ids.length && !c.ids.every((id) => el.getAttribute('id') === id)) return false;
  if (c.classes.length) {
    const cls = (el.getAttribute('class') ?? '').split(/\s+/);
    if (!c.classes.every((k) => cls.includes(k))) return false;
  }
  return true;
}

/** Tổng số lần đối sánh tối đa cho một tài liệu; vượt → bỏ phần CSS còn lại (SVG vẫn được làm sạch đầy đủ). */
export const MATCH_BUDGET = 5_000_000;

export class MatchBudgetError extends Error {
  constructor() {
    super('css match budget exceeded');
  }
}

/**
 * Đối sánh bộ chọn có ghi nhớ (memo) theo (phần tử, vị trí phần trong bộ chọn), nên mỗi cặp chỉ tính một lần:
 * O(số phần tử × số phần) cho mỗi quy tắc, kể cả bộ chọn kiểu "x g g g … rect" trên cây lồng sâu (cách đệ quy
 * thông thường phải thử mọi tổ hợp tổ tiên → bùng nổ hàm mũ, treo trang). Có thêm ngân sách số bước.
 */
export class SelectorMatcher {
  private steps = 0;
  /** parts → (phần tử → ô nhớ: [0, n) = "khớp tại chính phần tử", [n, 2n) = "khớp tại phần tử hoặc tổ tiên"). 0 = chưa tính, 1 = sai, 2 = đúng. */
  private memo = new Map<Compound[], Map<Element, Uint8Array>>();

  constructor(private budget = MATCH_BUDGET) {}

  private cell(parts: Compound[], el: Element): Uint8Array {
    let m = this.memo.get(parts);
    if (!m) {
      m = new Map();
      this.memo.set(parts, m);
    }
    let c = m.get(el);
    if (!c) {
      c = new Uint8Array(parts.length * 2);
      m.set(el, c);
    }
    return c;
  }

  /** Các phần 0..i khớp, với phần i khớp chính `el`. */
  private self(el: Element, parts: Compound[], i: number): boolean {
    const c = this.cell(parts, el);
    if (c[i]) return c[i] === 2;
    if (++this.steps > this.budget) throw new MatchBudgetError();
    const part = parts[i]!;
    let ok = matchCompound(el, part);
    if (ok && i > 0) {
      const p = parentEl(el);
      ok = !!p && (part.comb === '>' ? this.self(p, parts, i - 1) : this.upward(p, parts, i - 1));
    }
    c[i] = ok ? 2 : 1;
    return ok;
  }

  /** Các phần 0..i khớp, với phần i khớp `el` hoặc một tổ tiên của `el`. Đi lên bằng vòng lặp (cây sâu không tràn ngăn xếp). */
  private upward(el: Element | null, parts: Compound[], i: number): boolean {
    const k = parts.length + i;
    const path: Element[] = [];
    let res = false;
    for (let e = el; e; e = parentEl(e)) {
      const c = this.cell(parts, e);
      if (c[k]) {
        res = c[k] === 2;
        break;
      }
      path.push(e);
      if (this.self(e, parts, i)) {
        res = true;
        break;
      }
    }
    for (const e of path) this.cell(parts, e)[k] = res ? 2 : 1;
    return res;
  }

  matches(el: Element, rule: Pick<CssRule, 'parts'>): boolean {
    const { parts } = rule;
    if (parts.length === 1) {
      // Bộ chọn một phần (phổ biến nhất, VD ".st0"): không cần ghi nhớ.
      if (++this.steps > this.budget) throw new MatchBudgetError();
      return matchCompound(el, parts[0]!);
    }
    return this.self(el, parts, parts.length - 1);
  }
}

export const matches = (el: Element, rule: Pick<CssRule, 'parts'>) => new SelectorMatcher().matches(el, rule);

// ───────────────────────────── làm sạch ─────────────────────────────

export interface SanitizeReport {
  /** Số phần tử/thuộc tính đã gỡ bỏ. */
  removed: number;
  /** Có chữ (<text>): PDF dùng phông chuẩn, dấu tiếng Việt có thể sai. */
  hasText: boolean;
}

function children(n: Node): Node[] {
  const out: Node[] = [];
  for (let i = 0; i < n.childNodes.length; i++) {
    const c = n.childNodes[i];
    if (c) out.push(c);
  }
  return out;
}

/** Làm sạch tài liệu SVG tại chỗ. Ném SvgError nếu không phải SVG hợp lệ. */
export function sanitizeSvgDocument(doc: Document): SanitizeReport {
  const root = doc.documentElement;
  if (!root || doc.getElementsByTagName('parsererror').length) throw new SvgError('invalid');
  if (root.localName !== 'svg' || root.namespaceURI !== SVG_NS) throw new SvgError('notSvg');
  let removed = 0;

  // 1. Chỉ thị xử lý / nút ngoài phần tử gốc (xml-stylesheet…)
  for (const n of children(doc)) {
    if (n.nodeType === 7) {
      doc.removeChild(n);
      removed++;
    }
  }

  // 2. Gom CSS trong <style>
  let css = '';
  const collect = (n: Node) => {
    for (const c of children(n)) {
      if (c.nodeType !== 1) continue;
      const e = c as Element;
      if (e.localName === 'style') css += `\n${e.textContent ?? ''}`;
      else collect(e);
    }
  };
  collect(root);
  let rules = parseCss(css);
  const matcher = new SelectorMatcher();

  // 3. Duyệt cây: xoá phần tử cấm, làm sạch thuộc tính, áp CSS thành thuộc tính
  const clean = (el: Element) => {
    let styleDecls: [string, string][] = [];
    const attrs: { name: string; localName: string; value: string }[] = [];
    for (let i = 0; i < el.attributes.length; i++) {
      const a = el.attributes[i] ?? el.attributes.item(i);
      if (a) attrs.push({ name: a.name, localName: a.localName ?? a.name, value: a.value });
    }
    for (const a of attrs) {
      const lname = a.localName.toLowerCase();
      const v = a.value.trim();
      let drop = false;
      if (lname.startsWith('on')) drop = true;
      else if (lname === 'style') {
        styleDecls = parseDecls(a.value);
        drop = true;
      } else if (lname === 'href') {
        drop = !(v.startsWith('#') || (el.localName === 'image' && IMG_DATA.test(v)));
      } else if (lname === 'base' || lname === 'src' || lname === 'srcdoc') drop = true;
      else if (!safeValue(a.value)) drop = true;
      if (drop) {
        el.removeAttribute(a.name);
        removed++;
      }
    }
    if (rules.length || styleDecls.length) {
      const applied = new Map<string, string>();
      let hit: CssRule[] = [];
      try {
        hit = rules.filter((r) => matcher.matches(el, r));
      } catch (e) {
        if (!(e instanceof MatchBudgetError)) throw e;
        // CSS quá nặng để đối sánh: bỏ CSS từ đây (chỉ ảnh hưởng màu/nét), vẫn làm sạch đầy đủ.
        rules = [];
      }
      hit
        .sort((p, q) => p.specificity - q.specificity || p.order - q.order)
        .forEach((r) => r.decls.forEach(([k, v]) => applied.set(k, v)));
      for (const [k, v] of styleDecls) applied.set(k, v);
      for (const [k, v] of applied) el.setAttribute(k, v);
    }
  };
  const walk = (el: Element) => {
    clean(el);
    for (const c of children(el)) {
      if (c.nodeType === 1) {
        const e = c as Element;
        if (e.namespaceURI !== SVG_NS || BLOCKED.has(e.localName)) {
          el.removeChild(e);
          removed++;
        } else walk(e);
      } else if (c.nodeType === 7) {
        el.removeChild(c);
        removed++;
      }
    }
  };
  walk(root);

  return { removed, hasText: root.getElementsByTagName('text').length > 0 };
}
