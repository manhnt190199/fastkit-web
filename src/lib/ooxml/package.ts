/**
 * Đóng gói Open Packaging Conventions (OPC) — phần chung của .docx/.xlsx/.pptx:
 * [Content_Types].xml, các file quan hệ _rels/*.rels, docProps/core.xml và nén zip (fflate zipSync).
 */
import { strToU8, zipSync, type Zippable } from 'fflate';
import { CONTENT_TYPE, NS } from './ns';
import { esc, XML_DECL } from './xml';

export interface Part {
  /** Đường dẫn trong gói, KHÔNG có "/" đầu (VD "word/document.xml"). */
  path: string;
  data: string | Uint8Array;
  /** Content type cho phần này (ghi thành Override). Bỏ trống → dùng Default theo đuôi file. */
  contentType?: string;
}

export interface Rel {
  id: string;
  type: string;
  /** Đường dẫn tương đối so với thư mục chứa phần nguồn (VD "media/image1.jpeg"). */
  target: string;
}

/** Nội dung file .rels. */
export function relsXml(rels: readonly Rel[]): string {
  const items = rels.map(
    (r) => `<Relationship Id="${esc(r.id)}" Type="${esc(r.type)}" Target="${esc(r.target)}"/>`,
  );
  return `${XML_DECL}<Relationships xmlns="${NS.packageRels}">${items.join('')}</Relationships>`;
}

/** Content type mặc định theo đuôi file. */
const DEFAULTS: Record<string, string> = {
  rels: CONTENT_TYPE.rels,
  xml: CONTENT_TYPE.xml,
  jpeg: CONTENT_TYPE.jpeg,
  jpg: CONTENT_TYPE.jpeg,
  png: CONTENT_TYPE.png,
};

/** [Content_Types].xml: Default cho các đuôi dùng trong gói + Override cho từng phần có content type riêng. */
export function contentTypesXml(parts: readonly Part[]): string {
  const exts = new Set<string>(['rels', 'xml']);
  for (const p of parts) {
    const ext = p.path.slice(p.path.lastIndexOf('.') + 1).toLowerCase();
    if (DEFAULTS[ext]) exts.add(ext);
  }
  const defaults = [...exts].map((e) => `<Default Extension="${e}" ContentType="${DEFAULTS[e]}"/>`);
  const overrides = parts
    .filter((p) => p.contentType)
    .map((p) => `<Override PartName="/${esc(p.path)}" ContentType="${esc(p.contentType ?? '')}"/>`);
  return `${XML_DECL}<Types xmlns="${NS.contentTypes}">${defaults.join('')}${overrides.join('')}</Types>`;
}

/** Ngày giờ dạng W3CDTF (không có phần nghìn giây) cho docProps/core.xml. */
export function w3cdtf(d: Date): string {
  return d.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

export interface CoreProps {
  title?: string;
  creator?: string;
  created?: Date;
}

/** docProps/core.xml tối thiểu. */
export function corePropsXml({ title, creator, created = new Date() }: CoreProps): string {
  const time = w3cdtf(created);
  return (
    `${XML_DECL}<cp:coreProperties xmlns:cp="${NS.coreProps}" xmlns:dc="${NS.dc}" xmlns:dcterms="${NS.dcterms}" xmlns:xsi="${NS.xsi}">` +
    (title ? `<dc:title>${esc(title)}</dc:title>` : '') +
    (creator ? `<dc:creator>${esc(creator)}</dc:creator>` : '') +
    `<dcterms:created xsi:type="dcterms:W3CDTF">${time}</dcterms:created>` +
    `<dcterms:modified xsi:type="dcterms:W3CDTF">${time}</dcterms:modified>` +
    `</cp:coreProperties>`
  );
}

/**
 * Nén các phần thành gói zip. [Content_Types].xml được tạo tự động và đặt đầu tiên.
 * Phần XML nén deflate; ảnh (đã nén sẵn) chỉ lưu (level 0) cho nhanh.
 */
export function zipPackage(parts: readonly Part[]): Uint8Array {
  const entries: Zippable = {};
  entries['[Content_Types].xml'] = [strToU8(contentTypesXml(parts)), { level: 6 }];
  for (const p of parts) {
    if (p.path in entries) throw new Error(`Phần bị trùng trong gói: ${p.path}`);
    entries[p.path] = typeof p.data === 'string' ? [strToU8(p.data), { level: 6 }] : [p.data, { level: 0 }];
  }
  return zipSync(entries);
}
