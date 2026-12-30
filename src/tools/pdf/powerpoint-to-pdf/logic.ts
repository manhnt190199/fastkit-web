/**
 * Logic thuần cho PowerPoint → PDF: đọc khổ slide (sldSz), thứ tự slide thật (sldIdLst — không phải tên file
 * slideN.xml), slide ẩn (show="0", PowerPoint không xuất ra PDF). Chạy được trong Node (test).
 */
import { attrLocal, child, children, find, parseXml } from '@/lib/office/xml';
import { getPart, resolvePart, unzipOffice, utf8 } from '@/lib/office/zip';
import { emuToPt } from '@/lib/office/capture-logic';

export interface Presentation {
  /** Khổ slide, pt. */
  widthPt: number;
  heightPt: number;
  /** Đường dẫn các slide theo thứ tự trình chiếu (VD "ppt/slides/slide3.xml"). */
  slides: string[];
  /** Các slide bị ẩn. */
  hidden: Set<string>;
}

/** Mặc định khi file không ghi khổ: 4:3 (10 × 7,5 inch). */
const DEFAULT_SIZE = { cx: 9_144_000, cy: 6_858_000 };

export function parsePresentationXml(presXml: string, relsXml: string): Omit<Presentation, 'hidden'> {
  const pres = find(parseXml(presXml), 'presentation');
  const sz = child(pres, 'sldSz')?.attrs;
  const cx = Number(sz?.cx);
  const cy = Number(sz?.cy);
  const rels = new Map<string, string>();
  for (const r of children(find(parseXml(relsXml), 'Relationships'), 'Relationship'))
    if (r.attrs.Id && r.attrs.Target) rels.set(r.attrs.Id, resolvePart('ppt/', r.attrs.Target));
  const slides: string[] = [];
  for (const s of children(child(pres, 'sldIdLst'), 'sldId')) {
    const target = rels.get(attrLocal(s.attrs, 'id') ?? '');
    if (target) slides.push(target);
  }
  return {
    widthPt: emuToPt(cx > 0 ? cx : DEFAULT_SIZE.cx),
    heightPt: emuToPt(cy > 0 ? cy : DEFAULT_SIZE.cy),
    slides,
  };
}

/** Slide bị ẩn: thẻ gốc <p:sld show="0">. Chỉ đọc thẻ đầu tiên. */
export function isHiddenSlide(slideXml: string): boolean {
  const m = /<(?:\w+:)?sld\b[^>]*>/.exec(slideXml);
  return !!m && /\sshow\s*=\s*["'](0|false)["']/.test(m[0]);
}

/** Đọc thông tin trình chiếu từ bytes .pptx (chỉ giải nén presentation.xml, rels và các slide XML). */
export function readPresentation(bytes: Uint8Array): Presentation {
  const files = unzipOffice(bytes, (n) => {
    const l = n.toLowerCase();
    return (
      l === 'ppt/presentation.xml' ||
      l === 'ppt/_rels/presentation.xml.rels' ||
      /^ppt\/slides\/slide\d+\.xml$/.test(l)
    );
  });
  const info = parsePresentationXml(
    utf8(getPart(files, 'ppt/presentation.xml')),
    utf8(getPart(files, 'ppt/_rels/presentation.xml.rels')),
  );
  const hidden = new Set<string>();
  for (const s of info.slides) if (isHiddenSlide(utf8(getPart(files, s)))) hidden.add(s);
  return { ...info, hidden };
}

/**
 * Thứ tự chụp: `rendered` là tên slide theo thứ tự thư viện dựng (sắp theo số trong tên file).
 * Trả về chỉ số trong `rendered`, theo thứ tự trình chiếu, bỏ slide ẩn. Thiếu thông tin → giữ thứ tự dựng.
 */
export function captureOrder(rendered: string[], pres: Pick<Presentation, 'slides' | 'hidden'>): number[] {
  const norm = (s: string) => s.replace(/^\/+/, '').toLowerCase();
  const pos = new Map(rendered.map((n, i) => [norm(n), i]));
  const hidden = new Set([...pres.hidden].map(norm));
  const order: number[] = [];
  const used = new Set<number>();
  for (const s of pres.slides) {
    const i = pos.get(norm(s));
    if (i == null || used.has(i)) continue;
    used.add(i);
    if (!hidden.has(norm(s))) order.push(i);
  }
  if (!pres.slides.length || !used.size) return rendered.map((_, i) => i);
  return order;
}
