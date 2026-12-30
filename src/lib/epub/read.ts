/**
 * Đọc sách EPUB (2 và 3) thành mô hình nội dung thuần (./model.ts) — chạy trên trình duyệt (DOMParser) và Node
 * (test, @xmldom/xmldom): hàm phân tích XML/HTML được TRUYỀN VÀO (./dom.ts cho trình duyệt).
 *
 * Các bước: giải nén có giới hạn (chống zip bomb) → META-INF/container.xml → gói OPF (metadata, manifest, spine)
 * → mục lục (nav.xhtml của EPUB 3, hoặc toc.ncx của EPUB 2) → duyệt từng tài liệu XHTML theo thứ tự spine.
 *
 * AN TOÀN — nội dung EPUB là HTML KHÔNG TIN CẬY:
 * - Chỉ phân tích bằng DOMParser (tài liệu "trơ": không chạy script, không tải tài nguyên) rồi duyệt nút để lấy
 *   chữ và đường dẫn ảnh; KHÔNG BAO GIỜ chèn vào DOM của trang, không dùng innerHTML.
 * - Bỏ qua script, style, form, iframe, object, video/audio… Không đọc CSS.
 * - Ảnh chỉ lấy từ BÊN TRONG gói zip; mọi đường dẫn có scheme (http:, data:, file:…) hoặc "//" đều bị bỏ.
 * - Sách có DRM (META-INF/encryption.xml mã hoá nội dung, rights.xml, sinf.xml) → lỗi 'drm' (không giải mã).
 */
import { unzipSync, strFromU8 } from 'fflate';
import { LIMITS } from '@/config/limits';
import { EpubError } from './errors';
import type { Block, EpubBook, EpubChapter, HeadingLevel, Inline, TocEntry } from './model';

// ───────────────────────────── DOM tối thiểu (trình duyệt và xmldom đều thoả) ─────────────────────────────

export interface XNode {
  nodeType: number;
  nodeName: string;
  localName?: string | null;
  nodeValue: string | null;
  textContent?: string | null;
  childNodes: ArrayLike<XNode>;
  getAttribute?(name: string): string | null;
  getAttributeNS?(ns: string | null, name: string): string | null;
  hasAttribute?(name: string): boolean;
}

export interface XDoc {
  documentElement: XNode | null;
}

export type XmlType = 'application/xml' | 'application/xhtml+xml' | 'text/html';

/** Phân tích chuỗi thành tài liệu; trả về null nếu không phân tích được (XML sai cú pháp). */
export type ParseFn = (text: string, type: XmlType) => XDoc | null;

const NS_OPS = 'http://www.idpf.org/2007/ops';
const NS_XLINK = 'http://www.w3.org/1999/xlink';

const ELEMENT = 1;
const TEXT = 3;
const CDATA = 4;

const lname = (n: XNode) => (n.localName || n.nodeName.replace(/^.*:/, '')).toLowerCase();

function attr(n: XNode, name: string): string | null {
  const v = n.getAttribute?.(name);
  return v === undefined || v === '' ? null : v;
}

function attrNS(n: XNode, ns: string, local: string, qname: string): string | null {
  let v: string | null | undefined;
  try {
    v = n.getAttributeNS?.(ns, local);
  } catch {
    v = null;
  }
  return v || attr(n, qname);
}

function children(n: XNode): XNode[] {
  const out: XNode[] = [];
  const list = n.childNodes;
  for (let i = 0; i < list.length; i++) {
    const c = list[i];
    if (c && c.nodeType === ELEMENT) out.push(c);
  }
  return out;
}

const firstChild = (n: XNode, name: string) => children(n).find((c) => lname(c) === name) ?? null;

/** Tìm phần tử theo tên cục bộ (bỏ tiền tố namespace), duyệt theo chiều sâu. */
function findAll(root: XNode, name: string, out: XNode[] = [], depth = 0): XNode[] {
  if (depth > 200) return out;
  for (const c of children(root)) {
    if (lname(c) === name) out.push(c);
    findAll(c, name, out, depth + 1);
  }
  return out;
}

const textOf = (n: XNode | null) => clean(n?.textContent ?? '').replace(/\s+/g, ' ').trim();

/** NFC, bỏ ký tự điều khiển, gạch nối mềm và ký tự độ rộng 0. */
function clean(s: string): string {
  // eslint-disable-next-line no-control-regex
  return s.normalize('NFC').replace(/[\u0000-\u0008\u000b\u000e-\u001f\u007f\u00ad\u200b\ufeff]/g, '');
}

// ───────────────────────────── Đường dẫn trong gói ─────────────────────────────

const dirOf = (p: string) => (p.includes('/') ? p.slice(0, p.lastIndexOf('/') + 1) : '');

/**
 * Ghép đường dẫn tương đối (href trong tài liệu, đã mã hoá URL) với thư mục gốc → đường dẫn trong gói + fragment.
 * Liên kết ra ngoài (có scheme, "//") → null.
 */
export function resolveHref(baseDir: string, href: string): { path: string; frag: string } | null {
  const h = href.trim();
  if (!h || /^[a-z][a-z0-9+.-]*:/i.test(h) || h.startsWith('//')) return null;
  const hash = h.indexOf('#');
  let frag = hash >= 0 ? h.slice(hash + 1) : '';
  let p = hash >= 0 ? h.slice(0, hash) : h;
  const q = p.indexOf('?');
  if (q >= 0) p = p.slice(0, q);
  const dec = (s: string) => {
    try {
      return decodeURIComponent(s);
    } catch {
      return s;
    }
  };
  frag = dec(frag);
  if (!p) return { path: '', frag };
  const parts = (p.startsWith('/') ? p.slice(1) : baseDir + p).split('/');
  const out: string[] = [];
  for (const s of parts) {
    if (s === '..') out.pop();
    else if (s !== '.' && s !== '') out.push(dec(s));
  }
  return { path: out.join('/'), frag };
}

// ───────────────────────────── Giải nén ─────────────────────────────

/** Đuôi file không bao giờ cần đọc (font, âm thanh, video) — không giải nén để tiết kiệm bộ nhớ. */
const SKIP_EXT = /\.(?:ttf|otf|woff2?|eot|mp3|mp4|m4a|m4v|aac|ogg|oga|ogv|webm|wav|opus|mov|avi)$/i;

export function unzipEpub(bytes: Uint8Array, maxBytes: number = LIMITS.maxUnzippedBytes): Map<string, Uint8Array> {
  if (!(bytes.length > 4 && bytes[0] === 0x50 && bytes[1] === 0x4b)) throw new EpubError('corrupt', 'not zip');
  let total = 0;
  let out: Record<string, Uint8Array>;
  try {
    out = unzipSync(bytes, {
      filter(f) {
        if (f.name.endsWith('/') || SKIP_EXT.test(f.name)) return false;
        total += f.originalSize;
        if (total > maxBytes) throw new EpubError('tooLarge');
        return true;
      },
    });
  } catch (e) {
    if (e instanceof EpubError) throw e;
    if (e instanceof RangeError) throw new EpubError('tooLarge');
    throw new EpubError('corrupt', String((e as Error)?.message ?? e));
  }
  const map = new Map<string, Uint8Array>();
  for (const [k, v] of Object.entries(out)) map.set(k.replace(/^\/+/, ''), v);
  return map;
}

function getFile(files: Map<string, Uint8Array>, path: string): Uint8Array | undefined {
  const hit = files.get(path);
  if (hit) return hit;
  const lower = path.toLowerCase();
  for (const [k, v] of files) if (k.toLowerCase() === lower) return v;
  return undefined;
}

function utf8(b: Uint8Array): string {
  const s = strFromU8(b);
  return s.charCodeAt(0) === 0xfeff ? s.slice(1) : s;
}

/** Văn bản của tài liệu: UTF-8, hoặc UTF-16 nếu có BOM. */
function decodeText(b: Uint8Array): string {
  if (b.length >= 2 && ((b[0] === 0xff && b[1] === 0xfe) || (b[0] === 0xfe && b[1] === 0xff))) {
    try {
      return new TextDecoder(b[0] === 0xff ? 'utf-16le' : 'utf-16be').decode(b);
    } catch {
      /* rơi xuống UTF-8 */
    }
  }
  return utf8(b);
}

// ───────────────────────────── DRM ─────────────────────────────

/** Thuật toán "làm rối font" (không phải DRM nội dung). */
const FONT_OBFUSCATION = new Set(['http://www.idpf.org/2008/embedding', 'http://ns.adobe.com/pdf/enc#RC']);

export function detectDrm(files: Map<string, Uint8Array>, parse: ParseFn): boolean {
  if (getFile(files, 'META-INF/rights.xml') || getFile(files, 'META-INF/sinf.xml')) return true;
  const enc = getFile(files, 'META-INF/encryption.xml');
  if (!enc) return false;
  const doc = parse(utf8(enc), 'application/xml');
  if (!doc?.documentElement) return true; // không đọc được bảng mã hoá → coi như có DRM
  for (const ed of findAll(doc.documentElement, 'encrypteddata')) {
    const method = firstChild(ed, 'encryptionmethod');
    const alg = method ? attr(method, 'Algorithm') : null;
    const ref = findAll(ed, 'cipherreference')[0];
    const uri = ref ? (attr(ref, 'URI') ?? '') : '';
    const isFont = /\.(?:ttf|otf|woff2?)$/i.test(uri);
    if (!(alg && FONT_OBFUSCATION.has(alg) && isFont) && !isFont) return true;
  }
  return false;
}

// ───────────────────────────── Gói OPF ─────────────────────────────

interface ManifestItem {
  id: string;
  path: string;
  type: string;
  props: string;
}

interface Package {
  opfPath: string;
  title: string;
  author: string;
  language: string;
  manifest: Map<string, ManifestItem>;
  spine: { item: ManifestItem; linear: boolean }[];
  ncx: ManifestItem | null;
  nav: ManifestItem | null;
}

function readPackage(files: Map<string, Uint8Array>, parse: ParseFn): Package {
  const containerBytes = getFile(files, 'META-INF/container.xml');
  let opfPath: string | null = null;
  if (containerBytes) {
    const c = parse(utf8(containerBytes), 'application/xml');
    const rf = c?.documentElement ? findAll(c.documentElement, 'rootfile') : [];
    const pick = rf.find((r) => (attr(r, 'media-type') ?? '') === 'application/oebps-package+xml') ?? rf[0];
    const fp = pick ? attr(pick, 'full-path') : null;
    if (fp) opfPath = resolveHref('', fp)?.path ?? null;
  }
  // Thiếu container.xml (file "gần đúng chuẩn"): tìm file .opf đầu tiên
  if (!opfPath || !getFile(files, opfPath)) opfPath = [...files.keys()].find((k) => /\.opf$/i.test(k)) ?? null;
  const opfBytes = opfPath ? getFile(files, opfPath) : undefined;
  if (!opfPath || !opfBytes) throw new EpubError('corrupt', 'no opf');
  const opf = parse(utf8(opfBytes), 'application/xml');
  const root = opf?.documentElement;
  if (!root) throw new EpubError('corrupt', 'bad opf');
  const base = dirOf(opfPath);

  const metadata = findAll(root, 'metadata')[0] ?? root;
  const titles = findAll(metadata, 'title').map((n) => textOf(n)).filter(Boolean);
  const creators = findAll(metadata, 'creator').map((n) => textOf(n)).filter(Boolean);
  const language = findAll(metadata, 'language').map((n) => textOf(n)).find(Boolean) ?? '';

  const manifest = new Map<string, ManifestItem>();
  for (const it of findAll(root, 'item')) {
    const id = attr(it, 'id');
    const href = attr(it, 'href');
    const r = href ? resolveHref(base, href) : null;
    if (!id || !r?.path) continue;
    manifest.set(id, { id, path: r.path, type: (attr(it, 'media-type') ?? '').toLowerCase(), props: attr(it, 'properties') ?? '' });
  }
  const spineEl = findAll(root, 'spine')[0];
  const spine: Package['spine'] = [];
  if (spineEl) {
    for (const ref of findAll(spineEl, 'itemref')) {
      const item = manifest.get(attr(ref, 'idref') ?? '');
      if (item) spine.push({ item, linear: (attr(ref, 'linear') ?? 'yes') !== 'no' });
    }
  }
  const tocId = spineEl ? attr(spineEl, 'toc') : null;
  const items = [...manifest.values()];
  const ncx = (tocId ? manifest.get(tocId) : undefined) ?? items.find((i) => i.type === 'application/x-dtbncx+xml') ?? null;
  const nav = items.find((i) => i.props.split(/\s+/).includes('nav')) ?? null;
  return { opfPath, title: titles[0] ?? '', author: creators.join(', '), language, manifest, spine, ncx, nav };
}

// ───────────────────────────── Mục lục ─────────────────────────────

interface RawToc {
  title: string;
  depth: number;
  path: string;
  frag: string;
}

function readNav(doc: XDoc, navPath: string): RawToc[] {
  const root = doc.documentElement;
  if (!root) return [];
  const navs = findAll(root, 'nav');
  const isToc = (n: XNode) => (attrNS(n, NS_OPS, 'type', 'epub:type') ?? '').split(/\s+/).includes('toc');
  const nav = navs.find(isToc) ?? navs[0];
  if (!nav) return [];
  const out: RawToc[] = [];
  const base = dirOf(navPath);
  const walkList = (ol: XNode, depth: number) => {
    if (depth > 12) return;
    for (const li of children(ol).filter((c) => lname(c) === 'li')) {
      const kids = children(li);
      const label = kids.find((c) => lname(c) === 'a' || lname(c) === 'span') ?? null;
      const href = label && lname(label) === 'a' ? attr(label, 'href') : null;
      const r = href ? resolveHref(base, href) : null;
      const title = textOf(label);
      if (title && r?.path) out.push({ title, depth, path: r.path, frag: r.frag });
      for (const sub of kids.filter((c) => lname(c) === 'ol' || lname(c) === 'ul')) walkList(sub, depth + 1);
    }
  };
  for (const ol of children(nav).filter((c) => lname(c) === 'ol' || lname(c) === 'ul')) walkList(ol, 0);
  return out;
}

function readNcx(doc: XDoc, ncxPath: string): RawToc[] {
  const root = doc.documentElement;
  const map = root ? findAll(root, 'navmap')[0] : undefined;
  if (!map) return [];
  const out: RawToc[] = [];
  const base = dirOf(ncxPath);
  const walk = (n: XNode, depth: number) => {
    if (depth > 12) return;
    for (const np of children(n).filter((c) => lname(c) === 'navpoint')) {
      const label = firstChild(np, 'navlabel');
      const title = textOf(label ? firstChild(label, 'text') : null);
      const content = firstChild(np, 'content');
      const r = content ? resolveHref(base, attr(content, 'src') ?? '') : null;
      if (title && r?.path) out.push({ title, depth, path: r.path, frag: r.frag });
      walk(np, depth + 1);
    }
  };
  walk(map, 0);
  return out;
}

// ───────────────────────────── Nội dung chương ─────────────────────────────

const SKIP = new Set([
  'head', 'script', 'style', 'noscript', 'template', 'link', 'meta', 'title', 'base',
  'form', 'input', 'button', 'select', 'option', 'optgroup', 'textarea', 'label', 'fieldset', 'legend', 'datalist', 'output',
  'iframe', 'frame', 'frameset', 'object', 'embed', 'applet', 'param', 'video', 'audio', 'source', 'track', 'canvas',
  'map', 'area', 'math', 'rt', 'rp', 'dialog',
]);

const BLOCK = new Set([
  'address', 'article', 'aside', 'body', 'center', 'dd', 'details', 'div', 'dl', 'dt', 'figcaption', 'figure',
  'footer', 'header', 'hgroup', 'main', 'nav', 'section', 'summary', 'caption', 'table', 'thead', 'tbody', 'tfoot', 'html',
]);

const hasOwn = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);

const HEADINGS: Record<string, HeadingLevel> = { h1: 1, h2: 2, h3: 3, h4: 4, h5: 5, h6: 6 };

interface Style {
  bold: boolean;
  italic: boolean;
  mono: boolean;
}

interface ListCtx {
  ordered: boolean;
  n: number;
}

/** Duyệt cây XHTML của một chương, sinh danh sách khối. */
class ChapterWalker {
  blocks: Block[] = [];
  /** id → số thứ tự khối. Object không có prototype: id như "constructor", "__proto__" là khoá bình thường. */
  anchors: Record<string, number> = Object.create(null) as Record<string, number>;
  private runs: Inline[] = [];
  private lists: ListCtx[] = [];
  private quote = 0;
  private pre = 0;
  private heading: HeadingLevel | null = null;
  private pendingMarker: string | undefined;
  private nodes = 0;

  constructor(
    private baseDir: string,
    private onImage: (path: string) => boolean,
  ) {}

  private push(text: string, st: Style) {
    if (!text) return;
    const last = this.runs[this.runs.length - 1];
    if (last && !!last.bold === st.bold && !!last.italic === st.italic && !!last.mono === st.mono) {
      last.text += text;
      return;
    }
    const r: Inline = { text };
    if (st.bold) r.bold = true;
    if (st.italic) r.italic = true;
    if (st.mono) r.mono = true;
    this.runs.push(r);
  }

  /** Kết thúc đoạn đang gom (nếu có chữ). */
  flush() {
    const runs = this.pre ? trimPre(this.runs) : normalizeRuns(this.runs);
    this.runs = [];
    if (!runs.length) return;
    if (this.heading) {
      this.blocks.push({ k: 'h', level: this.heading, runs });
      return;
    }
    const b: Block = { k: 'p', runs };
    if (this.lists.length) {
      b.list = { depth: this.lists.length };
      if (this.pendingMarker) b.list.marker = this.pendingMarker;
      this.pendingMarker = undefined;
    }
    if (this.quote) b.quote = this.quote;
    if (this.pre) b.pre = true;
    this.blocks.push(b);
  }

  private image(href: string | null, alt: string) {
    const r = href ? resolveHref(this.baseDir, href) : null;
    if (!r?.path || !this.onImage(r.path)) return;
    this.flush();
    this.blocks.push({ k: 'img', src: r.path, alt: clean(alt).replace(/\s+/g, ' ').trim() });
  }

  walk(n: XNode, st: Style, depth = 0): void {
    if (++this.nodes > 2_000_000 || depth > 400) return;
    if (n.nodeType === TEXT || n.nodeType === CDATA) {
      const raw = clean(n.nodeValue ?? '');
      this.push(this.pre ? raw.replace(/\r\n?/g, '\n') : raw.replace(/[\s\u00a0]+/g, ' '), st);
      return;
    }
    if (n.nodeType !== ELEMENT) return;
    const name = lname(n);
    if (SKIP.has(name)) return;
    if (n.hasAttribute?.('hidden')) return;
    const etype = attrNS(n, NS_OPS, 'type', 'epub:type') ?? '';
    const role = attr(n, 'role') ?? '';
    if (/\bpagebreak\b/.test(etype) || role === 'doc-pagebreak') return;

    const id = attr(n, 'id');
    const markAnchor = () => {
      // Phần tử nội dòng thuộc đoạn đang gom — đoạn đó sẽ là khối số blocks.length khi được flush
      if (id && !hasOwn(this.anchors, id)) this.anchors[id] = this.blocks.length;
    };

    if (name === 'br') {
      this.push('\n', st);
      return;
    }
    if (name === 'img') {
      markAnchor();
      this.image(attr(n, 'src'), attr(n, 'alt') ?? '');
      return;
    }
    if (name === 'svg') {
      // Ảnh bìa hay gặp: <svg><image xlink:href="cover.jpg"/></svg>. Không đọc gì khác của SVG.
      markAnchor();
      for (const im of findAll(n, 'image')) this.image(attrNS(im, NS_XLINK, 'href', 'xlink:href') ?? attr(im, 'href'), '');
      return;
    }
    if (name === 'hr') {
      this.flush();
      markAnchor();
      this.blocks.push({ k: 'hr' });
      return;
    }

    const kids = n.childNodes;
    const walkKids = (s: Style) => {
      for (let i = 0; i < kids.length; i++) {
        const c = kids[i];
        if (c) this.walk(c, s, depth + 1);
      }
    };

    const level = HEADINGS[name];
    if (level) {
      this.flush();
      markAnchor();
      const prev = this.heading;
      this.heading = level;
      walkKids({ ...st, bold: false });
      this.flush();
      this.heading = prev;
      return;
    }

    if (name === 'ul' || name === 'ol') {
      this.flush();
      markAnchor();
      const start = Number(attr(n, 'start'));
      this.lists.push({ ordered: name === 'ol', n: Number.isInteger(start) ? start - 1 : 0 });
      walkKids(st);
      this.flush();
      this.lists.pop();
      return;
    }
    if (name === 'li') {
      this.flush();
      markAnchor();
      const ctx = this.lists[this.lists.length - 1];
      if (!ctx) this.lists.push({ ordered: false, n: 0 });
      const cur = this.lists[this.lists.length - 1]!;
      const v = Number(attr(n, 'value'));
      cur.n = Number.isInteger(v) && v > 0 ? v : cur.n + 1;
      this.pendingMarker = cur.ordered ? `${cur.n}.` : '•';
      walkKids(st);
      this.flush();
      this.pendingMarker = undefined;
      if (!ctx) this.lists.pop();
      return;
    }
    if (name === 'blockquote') {
      this.flush();
      markAnchor();
      this.quote++;
      walkKids(st);
      this.flush();
      this.quote--;
      return;
    }
    if (name === 'pre') {
      this.flush();
      markAnchor();
      this.pre++;
      walkKids({ ...st, mono: true });
      this.flush();
      this.pre--;
      return;
    }
    if (name === 'tr') {
      this.flush();
      markAnchor();
      let first = true;
      for (const cell of children(n)) {
        const cn = lname(cell);
        if (cn !== 'td' && cn !== 'th') continue;
        if (!first) this.push('\t', st);
        first = false;
        const cs = cn === 'th' ? { ...st, bold: true } : st;
        const ck = cell.childNodes;
        for (let i = 0; i < ck.length; i++) {
          const c = ck[i];
          if (c) this.walk(c, cs, depth + 2);
        }
      }
      this.flush();
      return;
    }
    if (name === 'p' || BLOCK.has(name)) {
      this.flush();
      markAnchor();
      walkKids(st);
      this.flush();
      return;
    }

    // Chữ nội dòng
    markAnchor();
    const s2: Style =
      name === 'b' || name === 'strong'
        ? { ...st, bold: true }
        : name === 'i' || name === 'em' || name === 'cite' || name === 'dfn' || name === 'var'
          ? { ...st, italic: true }
          : name === 'code' || name === 'kbd' || name === 'samp' || name === 'tt'
            ? { ...st, mono: true }
            : st;
    walkKids(s2);
  }
}

const sameStyle = (a: Inline, b: Inline) => !!a.bold === !!b.bold && !!a.italic === !!b.italic && !!a.mono === !!b.mono;

/** Chuẩn hoá khoảng trắng của một đoạn thường: gộp khoảng trắng liên tiếp, bỏ khoảng trắng đầu/cuối dòng. */
export function normalizeRuns(runs: readonly Inline[]): Inline[] {
  const out: Inline[] = [];
  let prevSpace = true; // đầu đoạn: bỏ khoảng trắng
  for (const r of runs) {
    let t = '';
    for (const ch of r.text) {
      if (ch === '\n') {
        t = t.replace(/ +$/, '') + '\n';
        prevSpace = true;
      } else if (ch === ' ') {
        if (!prevSpace) t += ' ';
        prevSpace = true;
      } else if (ch === '\t') {
        t = t.replace(/ +$/, '') + '\t';
        prevSpace = true;
      } else {
        t += ch;
        prevSpace = false;
      }
    }
    if (!t) continue;
    const last = out[out.length - 1];
    if (last && sameStyle(last, r)) last.text += t;
    else out.push({ ...r, text: t });
  }
  // Bỏ khoảng trắng/xuống dòng ở cuối đoạn
  while (out.length) {
    const last = out[out.length - 1]!;
    last.text = last.text.replace(/[ \n\t]+$/, '');
    if (last.text) break;
    out.pop();
  }
  // Bỏ xuống dòng ở đầu đoạn
  while (out.length) {
    const first = out[0]!;
    first.text = first.text.replace(/^[ \n]+/, '');
    if (first.text) break;
    out.shift();
  }
  return out.some((r) => r.text.trim()) ? out : [];
}

/** Đoạn <pre>: giữ nguyên khoảng trắng, chỉ bỏ dòng trống đầu/cuối. */
function trimPre(runs: readonly Inline[]): Inline[] {
  const out = runs.filter((r) => r.text).map((r) => ({ ...r }));
  if (!out.some((r) => r.text.trim())) return [];
  out[0]!.text = out[0]!.text.replace(/^\n+/, '');
  out[out.length - 1]!.text = out[out.length - 1]!.text.replace(/\s+$/, '');
  return out.filter((r) => r.text);
}

/** Phân tích một tài liệu XHTML: thử XML trước (đúng chuẩn EPUB), lỗi cú pháp thì thử lại kiểu HTML. */
function parseContent(parse: ParseFn, text: string, path: string): XDoc | null {
  const xml = !/\.html?$/i.test(path) ? parse(text, 'application/xhtml+xml') : null;
  return xml ?? parse(text, 'text/html');
}

const IMAGE_EXT = /\.(?:jpe?g|png|gif|webp|bmp)$/i;

// ───────────────────────────── Đọc cả sách ─────────────────────────────

export interface ReadOptions {
  /** Giữ bytes ảnh (EPUB → PDF). EPUB → TXT không cần. */
  images?: boolean;
  /** Gọi sau mỗi chương (0..1) — có thể trả Promise để nhường giao diện. */
  onProgress?: (v: number) => void | Promise<void>;
}

export async function readEpub(bytes: Uint8Array, parse: ParseFn, opts: ReadOptions = {}): Promise<EpubBook> {
  const files = unzipEpub(bytes);
  if (detectDrm(files, parse)) throw new EpubError('drm');
  const pkg = readPackage(files, parse);

  // Thứ tự đọc: các mục "linear" theo spine, các mục phụ (linear="no", VD chú thích) để cuối
  const docTypes = /^(?:application\/xhtml\+xml|text\/html|application\/x-dtbook\+xml)$/;
  const order = [...pkg.spine.filter((s) => s.linear), ...pkg.spine.filter((s) => !s.linear)]
    .map((s) => s.item)
    .filter((it, i, arr) => (docTypes.test(it.type) || /\.x?html?$/i.test(it.path)) && arr.findIndex((x) => x.path === it.path) === i);
  if (!order.length) throw new EpubError('empty');

  const images = new Map<string, Uint8Array>();
  const seen = new Set<string>();
  const typeOf = new Map([...pkg.manifest.values()].map((m) => [m.path, m.type]));
  const keepImage = (path: string): boolean => {
    if (seen.has(path)) return true;
    const data = getFile(files, path);
    if (!data) return false;
    const type = typeOf.get(path) ?? '';
    if (!(type.startsWith('image/') || IMAGE_EXT.test(path))) return false;
    if (type === 'image/svg+xml' || /\.svg$/i.test(path)) return false;
    seen.add(path);
    if (opts.images) images.set(path, data);
    return true;
  };

  const chapters: EpubChapter[] = [];
  for (let i = 0; i < order.length; i++) {
    const item = order[i]!;
    const data = getFile(files, item.path);
    const doc = data ? parseContent(parse, decodeText(data), item.path) : null;
    const root = doc?.documentElement;
    if (root) {
      const body = findAll(root, 'body')[0] ?? root;
      const w = new ChapterWalker(dirOf(item.path), keepImage);
      w.walk(body, { bold: false, italic: false, mono: false });
      w.flush();
      chapters.push({ path: item.path, title: null, blocks: w.blocks, anchors: w.anchors });
    }
    await opts.onProgress?.((i + 1) / order.length);
  }

  // Mục lục: nav (EPUB 3) hoặc NCX (EPUB 2)
  let raw: RawToc[] = [];
  const navData = pkg.nav ? getFile(files, pkg.nav.path) : undefined;
  if (pkg.nav && navData) {
    const d = parseContent(parse, decodeText(navData), pkg.nav.path);
    if (d) raw = readNav(d, pkg.nav.path);
  }
  const ncxData = pkg.ncx ? getFile(files, pkg.ncx.path) : undefined;
  if (!raw.length && pkg.ncx && ncxData) {
    const d = parse(decodeText(ncxData), 'application/xml');
    if (d) raw = readNcx(d, pkg.ncx.path);
  }
  const byPath = new Map(chapters.map((c, i) => [c.path, i]));
  const toc: TocEntry[] = [];
  for (const r of raw) {
    const ci = byPath.get(r.path);
    if (ci === undefined) continue;
    const ch = chapters[ci]!;
    const block = r.frag && hasOwn(ch.anchors, r.frag) ? ch.anchors[r.frag]! : 0;
    toc.push({ title: r.title, depth: r.depth, chapter: ci, block: Math.min(block, Math.max(0, ch.blocks.length - 1)) });
    if (ch.title === null && block === 0) ch.title = r.title;
  }
  for (const ch of chapters) {
    if (ch.title !== null) continue;
    const h = ch.blocks.find((b) => b.k === 'h');
    if (h && h.k === 'h') ch.title = h.runs.map((r) => r.text).join('').replace(/\s+/g, ' ').trim() || null;
  }

  if (!chapters.some((c) => c.blocks.length)) throw new EpubError('empty');
  return {
    title: pkg.title,
    author: pkg.author,
    language: pkg.language,
    chapters,
    toc,
    images,
  };
}
