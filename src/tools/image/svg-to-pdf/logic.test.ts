import { describe, expect, it } from 'vitest';
import { DOMParser, XMLSerializer } from '@xmldom/xmldom';
import { intrinsicSize, layoutPage, MAX_PAGE_PT, PAPER, parseLength, parseViewBox, sanitizeOptions } from './logic';
import {
  MAX_SELECTOR_PARTS,
  MatchBudgetError,
  matches,
  parseCss,
  parseSelector,
  safeValue,
  sanitizeSvgDocument,
  SelectorMatcher,
  SvgError,
} from './sanitize';

/** Phân tích như trình duyệt (DOMParser image/svg+xml) — dùng @xmldom/xmldom trong Node. */
function parse(text: string): Document {
  return new DOMParser({ onError: () => {} }).parseFromString(text, 'image/svg+xml') as unknown as Document;
}
const serialize = (d: Document) => new XMLSerializer().serializeToString(d as never);
const byId = (d: Document, id: string) => {
  const all = d.getElementsByTagName('*');
  for (let i = 0; i < all.length; i++) if (all[i]!.getAttribute('id') === id) return all[i]!;
  throw new Error(id);
};

const EVIL = `<?xml version="1.0"?>
<?xml-stylesheet href="https://example.com/x.css"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="100" height="50" onload="alert(1)">
  <style>
    @import url("https://example.com/a.css");
    .a { fill: #ff0000; stroke: url(https://example.com/p.svg#x) }
    g > .b, #c { fill: blue !important }
    rect:hover { fill: green }
    @media print { .a { fill: black } }
  </style>
  <script>alert(document.cookie)</script>
  <foreignObject width="10" height="10"><div xmlns="http://www.w3.org/1999/xhtml">hi</div></foreignObject>
  <defs><linearGradient id="g1"><stop offset="0" stop-color="#000"/></linearGradient></defs>
  <a href="javascript:alert(1)"><rect id="r1" class="a" width="10" height="10" onclick="alert(2)"/></a>
  <a xlink:href="https://example.com/"><rect id="r2" width="10" height="10" fill="url(#g1)"/></a>
  <g><rect id="r3" class="b" width="5" height="5" style="stroke: #00ff00; fill: url(http://example.com/f)"/></g>
  <rect id="c" width="5" height="5"/>
  <use id="u1" href="#r1"/>
  <use id="u2" xlink:href="https://example.com/s.svg#a"/>
  <image id="i1" href="data:image/png;base64,iVBORw0KGgo=" width="1" height="1"/>
  <image id="i2" href="https://example.com/track.png" width="1" height="1"/>
  <image id="i3" href="data:image/svg+xml;base64,PHN2Zz4=" width="1" height="1"/>
  <animate attributeName="href" to="https://example.com"/>
  <set attributeName="fill" to="red"/>
  <text x="0" y="10">Xin chào</text>
</svg>`;

describe('làm sạch SVG', () => {
  const doc = parse(EVIL);
  const report = sanitizeSvgDocument(doc);
  const out = serialize(doc);

  it('không còn script, foreignObject, hoạt ảnh, style, sự kiện on*', () => {
    expect(out).not.toMatch(/<script|<foreignObject|<animate|<set |<style|onload|onclick|alert\(/i);
    expect(report.removed).toBeGreaterThan(5);
  });
  it('không còn bất kỳ tham chiếu ra mạng / javascript:', () => {
    expect(out).not.toMatch(/https?:\/\/evil|javascript:|@import|xml-stylesheet/i);
  });
  it('giữ tham chiếu nội bộ (#id) và ảnh nhúng PNG/JPEG; bỏ ảnh SVG nhúng', () => {
    expect(byId(doc, 'u1').getAttribute('href')).toBe('#r1');
    expect(byId(doc, 'u2').hasAttribute('xlink:href')).toBe(false);
    expect(byId(doc, 'r2').getAttribute('fill')).toBe('url(#g1)');
    expect(byId(doc, 'i1').getAttribute('href')).toMatch(/^data:image\/png;base64,/);
    expect(byId(doc, 'i2').hasAttribute('href')).toBe(false);
    expect(byId(doc, 'i3').hasAttribute('href')).toBe(false);
  });
  it('CSS trong <style> và style="" được gộp thành thuộc tính theo thứ tự ưu tiên', () => {
    expect(byId(doc, 'r1').getAttribute('fill')).toBe('#ff0000');
    expect(byId(doc, 'r1').hasAttribute('stroke')).toBe(false); // url() ra ngoài bị bỏ
    expect(byId(doc, 'r3').getAttribute('fill')).toBe('blue'); // g > .b; url() trong style="" bị bỏ
    expect(byId(doc, 'r3').getAttribute('stroke')).toBe('#00ff00');
    expect(byId(doc, 'r3').hasAttribute('style')).toBe(false);
    expect(byId(doc, 'c').getAttribute('fill')).toBe('blue');
    // Quy tắc trong @media bị bỏ, :hover không được hỗ trợ → bỏ qua
    expect(byId(doc, 'r2').getAttribute('fill')).toBe('url(#g1)');
  });
  it('phát hiện chữ (<text>) để cảnh báo phông', () => {
    expect(report.hasText).toBe(true);
  });
  it('không phải SVG / XML hỏng → lỗi rõ ràng', () => {
    expect(() => sanitizeSvgDocument(parse('<html xmlns="http://www.w3.org/1999/xhtml"><body/></html>'))).toThrow(SvgError);
    // Trình duyệt báo lỗi cú pháp bằng phần tử <parsererror> (Chrome: chèn vào trong <svg>)
    const broken = '<svg xmlns="http://www.w3.org/2000/svg"><parsererror xmlns="http://www.w3.org/1999/xhtml"/></svg>';
    expect(() => sanitizeSvgDocument(parse(broken))).toThrow(SvgError);
  });
});

describe('CSS tối giản', () => {
  it('độ ưu tiên: #id > .class > thẻ', () => {
    expect(parseSelector('#a')!.specificity).toBeGreaterThan(parseSelector('rect.b.c')!.specificity);
    expect(parseSelector('.b')!.specificity).toBeGreaterThan(parseSelector('g rect')!.specificity);
  });
  it('bộ chọn không hỗ trợ bị bỏ qua (không đoán sai)', () => {
    expect(parseSelector('rect:hover')).toBeNull();
    expect(parseSelector('[fill]')).toBeNull();
    expect(parseSelector('a + b')).toBeNull();
    expect(parseSelector('> a')).toBeNull();
  });
  it('bỏ chú thích, @-rule, thuộc tính không thuộc danh sách cho phép', () => {
    const rules = parseCss('/* x */ @font-face { src: url(http://e/f.woff) } .a { fill: red; behavior: url(x.htc); transform: none }');
    expect(rules).toHaveLength(1);
    expect(rules[0]!.decls).toEqual([['fill', 'red']]);
  });
  it('giá trị url() chỉ được trỏ #id nội bộ', () => {
    expect(safeValue('url(#a)')).toBe(true);
    expect(safeValue("url('#a') red")).toBe(true);
    expect(safeValue('url(https://x/y)')).toBe(false);
    expect(safeValue('url(#a) url(data:x)')).toBe(false);
    expect(safeValue('u\\72l(http://x)')).toBe(false);
  });
});

describe('đối sánh bộ chọn: không treo với CSS bệnh lý', () => {
  /** `depth` thẻ <g> lồng nhau, trong cùng là <rect id="t">. */
  const nested = (depth: number, style: string) =>
    `<svg xmlns="http://www.w3.org/2000/svg"><style>${style}</style>${'<g>'.repeat(depth)}<rect id="t" class="k"/>${'</g>'.repeat(depth)}</svg>`;

  it('bộ chọn "x g g … g rect" trên cây <g> lồng sâu chạy nhanh và cho kết quả đúng', () => {
    // Cách đệ quy cũ thử mọi tổ hợp tổ tiên: C(độ sâu, số phần) lần → hàng chục giây, treo trang.
    const bad = `x ${'g '.repeat(MAX_SELECTOR_PARTS - 2)}rect { fill: red }`;
    const good = `svg ${'g '.repeat(MAX_SELECTOR_PARTS - 2)}rect { stroke: blue }`;
    const doc = parse(nested(30, `${bad} ${good}`));
    const t0 = performance.now();
    sanitizeSvgDocument(doc);
    expect(performance.now() - t0).toBeLessThan(1000);
    expect(byId(doc, 't').hasAttribute('fill')).toBe(false);
    expect(byId(doc, 't').getAttribute('stroke')).toBe('blue');
  });

  it('kết quả đối sánh giữ nguyên ngữ nghĩa CSS (con cháu, con trực tiếp)', () => {
    const doc = parse(nested(3, ''));
    const t = byId(doc, 't');
    const m = (sel: string) => matches(t, parseSelector(sel)!);
    expect(m('svg rect')).toBe(true);
    expect(m('svg > g > g > g > rect.k')).toBe(true);
    expect(m('svg > rect')).toBe(false);
    expect(m('g g g rect')).toBe(true);
    expect(m('g g g g rect')).toBe(false);
    expect(m('svg > g g > rect#t')).toBe(true);
    expect(m('rect g')).toBe(false);
  });

  it('bộ chọn quá dài bị bỏ; vượt ngân sách đối sánh → bỏ CSS nhưng vẫn làm sạch xong', () => {
    expect(parseSelector('g '.repeat(MAX_SELECTOR_PARTS) + 'rect')).toBeNull();
    expect(parseSelector('g '.repeat(MAX_SELECTOR_PARTS - 1) + 'rect')).not.toBeNull();
    const doc = parse(nested(5, ''));
    const tiny = new SelectorMatcher(3);
    expect(() => {
      for (let i = 0; i < 10; i++) tiny.matches(byId(doc, 't'), parseSelector(`g.c${i} rect`)!);
    }).toThrow(MatchBudgetError);
  });
});

describe('kích thước SVG', () => {
  it('đổi đơn vị sang px CSS', () => {
    expect(parseLength('100')).toBe(100);
    expect(parseLength('100px')).toBe(100);
    expect(parseLength('72pt')).toBeCloseTo(96, 6);
    expect(parseLength('25.4mm')).toBeCloseTo(96, 6);
    expect(parseLength('2.54cm')).toBeCloseTo(96, 6);
    expect(parseLength('1in')).toBe(96);
    expect(parseLength(' 1E2 ')).toBe(100);
    expect(parseLength('100%')).toBeNull();
    expect(parseLength('-5')).toBeNull();
    expect(parseLength('auto')).toBeNull();
    expect(parseLength(null)).toBeNull();
  });
  it('viewBox: cách nhau bằng dấu phẩy hoặc khoảng trắng; kích thước ≤ 0 → bỏ', () => {
    expect(parseViewBox('0,0, 20 10')).toEqual({ x: 0, y: 0, w: 20, h: 10 });
    expect(parseViewBox('0 0 0 10')).toBeNull();
    expect(parseViewBox('0 0 10')).toBeNull();
  });
  it('kích thước thật: width/height có đơn vị, chỉ viewBox, thiếu một chiều, không có gì', () => {
    expect(intrinsicSize('210mm', '297mm', null)).toMatchObject({ guessed: false });
    expect(intrinsicSize('210mm', '297mm', null).w).toBeCloseTo(793.7, 1);
    expect(intrinsicSize(null, null, '0 0 400 200')).toEqual({ w: 400, h: 200, guessed: false });
    expect(intrinsicSize('100%', '100%', '0 0 400 200')).toEqual({ w: 400, h: 200, guessed: false });
    expect(intrinsicSize('800', null, '0 0 400 200')).toEqual({ w: 800, h: 400, guessed: false });
    expect(intrinsicSize(null, '50', '0 0 400 200')).toEqual({ w: 100, h: 50, guessed: false });
    expect(intrinsicSize(null, null, null)).toEqual({ w: 300, h: 150, guessed: true });
  });
});

describe('bố cục trang', () => {
  it('theo SVG: trang đúng kích thước (px → pt)', () => {
    expect(layoutPage(400, 200, { size: 'fit', orientation: 'auto', marginMm: 10 })).toEqual({
      pageW: 300,
      pageH: 150,
      x: 0,
      y: 0,
      w: 300,
      h: 150,
    });
  });
  it('theo SVG nhưng quá lớn → thu nhỏ vừa giới hạn PDF, giữ tỉ lệ', () => {
    const l = layoutPage(100_000, 50_000, { size: 'fit', orientation: 'auto', marginMm: 0 });
    expect(l.pageW).toBeCloseTo(MAX_PAGE_PT, 6);
    expect(l.pageH).toBeCloseTo(MAX_PAGE_PT / 2, 6);
  });
  it('A4 tự động xoay ngang cho SVG ngang, co vừa trong lề, căn giữa', () => {
    const l = layoutPage(400, 200, { size: 'a4', orientation: 'auto', marginMm: 10 });
    const [pw, ph] = PAPER.a4;
    expect(l.pageW).toBe(ph);
    expect(l.pageH).toBe(pw);
    const m = (10 * 72) / 25.4;
    expect(l.w).toBeCloseTo(ph - 2 * m, 6);
    expect(l.h).toBeCloseTo(l.w / 2, 6);
    expect(l.x).toBeCloseTo(m, 6);
    expect(l.y).toBeCloseTo((pw - l.h) / 2, 6);
  });
  it('ép hướng dọc; lề quá lớn bị giới hạn', () => {
    const l = layoutPage(400, 200, { size: 'letter', orientation: 'portrait', marginMm: 50 });
    expect(l.pageW).toBe(612);
    expect(l.pageH).toBe(792);
    expect(l.w).toBeGreaterThan(0);
    expect(l.x + l.w).toBeLessThanOrEqual(612);
  });
  it('tuỳ chọn hỏng → mặc định', () => {
    expect(sanitizeOptions({ size: 'b5', marginMm: 999, output: 'x' })).toEqual({
      size: 'fit',
      orientation: 'auto',
      marginMm: 50,
      output: 'merge',
    });
  });
});
