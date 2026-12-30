/**
 * Mã hoá / giải mã HTML entity (tên và số). Bảng tên gồm toàn bộ entity HTML 4 (Latin-1, Hy Lạp,
 * toán học, ký hiệu) và một số tên HTML5 hay gặp (gồm ă, đ, ĩ, ũ của tiếng Việt).
 */

const LATIN1 =
  'nbsp iexcl cent pound curren yen brvbar sect uml copy ordf laquo not shy reg macr deg plusmn sup2 sup3 acute micro para middot cedil sup1 ordm raquo frac14 frac12 frac34 iquest Agrave Aacute Acirc Atilde Auml Aring AElig Ccedil Egrave Eacute Ecirc Euml Igrave Iacute Icirc Iuml ETH Ntilde Ograve Oacute Ocirc Otilde Ouml times Oslash Ugrave Uacute Ucirc Uuml Yacute THORN szlig agrave aacute acirc atilde auml aring aelig ccedil egrave eacute ecirc euml igrave iacute icirc iuml eth ntilde ograve oacute ocirc otilde ouml divide oslash ugrave uacute ucirc uuml yacute thorn yuml';

const GREEK = 'Alpha Beta Gamma Delta Epsilon Zeta Eta Theta Iota Kappa Lambda Mu Nu Xi Omicron Pi Rho _ Sigma Tau Upsilon Phi Chi Psi Omega';

const OTHER: [string, number][] = [
  ['quot', 34], ['amp', 38], ['apos', 39], ['lt', 60], ['gt', 62],
  ['Abreve', 258], ['abreve', 259], ['Dstrok', 272], ['dstrok', 273], ['Itilde', 296], ['itilde', 297],
  ['OElig', 338], ['oelig', 339], ['Scaron', 352], ['scaron', 353], ['Utilde', 360], ['utilde', 361],
  ['Yuml', 376], ['fnof', 402], ['circ', 710], ['tilde', 732], ['thetasym', 977], ['upsih', 978], ['piv', 982],
  ['ensp', 8194], ['emsp', 8195], ['thinsp', 8201], ['zwnj', 8204], ['zwj', 8205], ['lrm', 8206], ['rlm', 8207],
  ['ndash', 8211], ['mdash', 8212], ['lsquo', 8216], ['rsquo', 8217], ['sbquo', 8218], ['ldquo', 8220],
  ['rdquo', 8221], ['bdquo', 8222], ['dagger', 8224], ['Dagger', 8225], ['bull', 8226], ['hellip', 8230],
  ['permil', 8240], ['prime', 8242], ['Prime', 8243], ['lsaquo', 8249], ['rsaquo', 8250], ['oline', 8254],
  ['frasl', 8260], ['euro', 8364], ['image', 8465], ['weierp', 8472], ['real', 8476], ['trade', 8482],
  ['alefsym', 8501], ['larr', 8592], ['uarr', 8593], ['rarr', 8594], ['darr', 8595], ['harr', 8596],
  ['crarr', 8629], ['lArr', 8656], ['uArr', 8657], ['rArr', 8658], ['dArr', 8659], ['hArr', 8660],
  ['forall', 8704], ['part', 8706], ['exist', 8707], ['empty', 8709], ['nabla', 8711], ['isin', 8712],
  ['notin', 8713], ['ni', 8715], ['prod', 8719], ['sum', 8721], ['minus', 8722], ['lowast', 8727],
  ['radic', 8730], ['prop', 8733], ['infin', 8734], ['ang', 8736], ['and', 8743], ['or', 8744], ['cap', 8745],
  ['cup', 8746], ['int', 8747], ['there4', 8756], ['sim', 8764], ['cong', 8773], ['asymp', 8776], ['ne', 8800],
  ['equiv', 8801], ['le', 8804], ['ge', 8805], ['sub', 8834], ['sup', 8835], ['nsub', 8836], ['sube', 8838],
  ['supe', 8839], ['oplus', 8853], ['otimes', 8855], ['perp', 8869], ['sdot', 8901], ['lceil', 8968],
  ['rceil', 8969], ['lfloor', 8970], ['rfloor', 8971], ['lang', 9001], ['rang', 9002], ['loz', 9674],
  ['spades', 9824], ['clubs', 9827], ['hearts', 9829], ['diams', 9830],
];

/** Tên → mã ký tự. */
export const NAME_TO_CODE: ReadonlyMap<string, number> = (() => {
  const m = new Map<string, number>();
  LATIN1.split(' ').forEach((n, i) => m.set(n, 160 + i));
  GREEK.split(' ').forEach((n, i) => {
    if (n === '_') return;
    m.set(n, 913 + i);
    m.set(n.toLowerCase(), 945 + i);
  });
  m.set('sigmaf', 962);
  for (const [n, c] of OTHER) m.set(n, c);
  return m;
})();

/** Mã ký tự → tên (ưu tiên tên đầu tiên; không dùng &apos; khi mã hoá vì HTML 4 không có). */
const CODE_TO_NAME: ReadonlyMap<number, string> = (() => {
  const m = new Map<number, string>();
  for (const [n, c] of NAME_TO_CODE) if (n !== 'apos' && !m.has(c)) m.set(c, n);
  return m;
})();

export type EncodeScope = 'special' | 'nonAscii';
export type EncodeStyle = 'named' | 'decimal' | 'hex';

export interface EncodeOptions {
  /** special: chỉ & < > " ' ; nonAscii: thêm mọi ký tự ngoài ASCII (chữ có dấu, emoji…). */
  scope: EncodeScope;
  style: EncodeStyle;
}

const SPECIAL = new Set([38, 60, 62, 34, 39]);

function entityFor(cp: number, style: EncodeStyle): string {
  if (style === 'named') {
    const n = CODE_TO_NAME.get(cp);
    if (n) return `&${n};`;
    return `&#${cp};`;
  }
  return style === 'hex' ? `&#x${cp.toString(16).toUpperCase()};` : `&#${cp};`;
}

export function encodeEntities(text: string, o: EncodeOptions): string {
  let out = '';
  for (const ch of text) {
    const cp = ch.codePointAt(0)!;
    const encode = SPECIAL.has(cp) || (o.scope === 'nonAscii' && cp > 126);
    out += encode ? entityFor(cp, o.style) : ch;
  }
  return out;
}

const ENTITY_RE = /&(?:#[xX]([0-9a-fA-F]{1,8})|#([0-9]{1,10})|([A-Za-z][A-Za-z0-9]{0,31}));/g;

function fromCode(cp: number): string {
  if (!Number.isFinite(cp) || cp <= 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)) return '\uFFFD';
  return String.fromCodePoint(cp);
}

export interface DecodeResult {
  text: string;
  /** Số entity đã giải mã. */
  count: number;
  /** Tên entity không nhận ra (giữ nguyên trong kết quả). */
  unknown: string[];
}

/** Giải mã &name; &#123; &#x1F600;. Entity không rõ tên được giữ nguyên. */
export function decodeEntities(text: string): DecodeResult {
  let count = 0;
  const unknown = new Set<string>();
  const out = text.replace(ENTITY_RE, (m, hex: string | undefined, dec: string | undefined, name: string | undefined) => {
    if (hex != null) {
      count++;
      return fromCode(parseInt(hex, 16));
    }
    if (dec != null) {
      count++;
      return fromCode(Number(dec));
    }
    const c = NAME_TO_CODE.get(name!);
    if (c == null) {
      unknown.add(m);
      return m;
    }
    count++;
    return String.fromCodePoint(c);
  });
  return { text: out, count, unknown: [...unknown].slice(0, 20) };
}
