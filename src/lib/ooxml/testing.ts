/**
 * CHỈ DÙNG TRONG TEST (vitest, Node): giải nén gói OOXML và phân tích từng phần XML bằng @xmldom/xmldom
 * (devDependency) — báo lỗi ngay khi XML không well-formed. Không import file này từ mã chạy trên trình duyệt.
 */
import { strFromU8, unzipSync } from 'fflate';
import { DOMParser, type Document as XmlDocument, type Element as XmlElement } from '@xmldom/xmldom';
import { NS } from './ns';

export interface OpenedPackage {
  files: Record<string, Uint8Array>;
  /** Mọi phần .xml / .rels đã phân tích. */
  xml: Record<string, XmlDocument>;
}

/** Phân tích XML; ném lỗi với mọi cảnh báo/lỗi của parser (không chấp nhận XML "gần đúng"). */
export function parseXml(text: string, name = 'xml'): XmlDocument {
  const parser = new DOMParser({
    onError: (level, msg) => {
      throw new Error(`${name}: ${level}: ${msg}`);
    },
  });
  return parser.parseFromString(text, 'text/xml');
}

export function openPackage(bytes: Uint8Array): OpenedPackage {
  const files = unzipSync(bytes);
  const xml: Record<string, XmlDocument> = {};
  for (const [path, data] of Object.entries(files)) {
    if (/\.(xml|rels)$/.test(path)) xml[path] = parseXml(strFromU8(data), path);
  }
  return { files, xml };
}

/** Lấy phần tử theo namespace + tên cục bộ. */
export function els(doc: XmlDocument | XmlElement, ns: string, local: string): XmlElement[] {
  return Array.from(doc.getElementsByTagNameNS(ns, local));
}

/** Kiểm tra các ràng buộc gói chung: mọi phần có content type, mọi quan hệ nội bộ trỏ tới phần có thật. */
export function checkPackage(pkg: OpenedPackage): string[] {
  const problems: string[] = [];
  const ct = pkg.xml['[Content_Types].xml'];
  if (!ct) return ['thiếu [Content_Types].xml'];
  const defaults = new Set(
    els(ct, NS.contentTypes, 'Default').map((e) => (e.getAttribute('Extension') ?? '').toLowerCase()),
  );
  const overrides = new Set(
    els(ct, NS.contentTypes, 'Override').map((e) => e.getAttribute('PartName') ?? ''),
  );
  for (const path of Object.keys(pkg.files)) {
    if (path === '[Content_Types].xml') continue;
    const ext = path.slice(path.lastIndexOf('.') + 1).toLowerCase();
    if (!overrides.has(`/${path}`) && !defaults.has(ext)) problems.push(`không có content type: ${path}`);
  }
  for (const o of overrides)
    if (!pkg.files[o.slice(1)]) problems.push(`Override trỏ tới phần không tồn tại: ${o}`);
  for (const [path, doc] of Object.entries(pkg.xml)) {
    if (!path.endsWith('.rels')) continue;
    // "_rels/.rels" → gốc ""; "word/_rels/document.xml.rels" → "word/"
    const base = path.replace(/_rels\/[^/]*\.rels$/, '');
    const ids = new Set<string>();
    for (const r of els(doc, NS.packageRels, 'Relationship')) {
      const id = r.getAttribute('Id') ?? '';
      if (ids.has(id)) problems.push(`${path}: Id trùng ${id}`);
      ids.add(id);
      const target = resolvePath(base, r.getAttribute('Target') ?? '');
      if (!pkg.files[target]) problems.push(`${path}: ${id} trỏ tới ${target} không tồn tại`);
    }
  }
  return problems;
}

function resolvePath(base: string, target: string): string {
  const out: string[] = [];
  for (const seg of (target.startsWith('/') ? target.slice(1) : base + target).split('/')) {
    if (seg === '..') out.pop();
    else if (seg && seg !== '.') out.push(seg);
  }
  return out.join('/');
}

/** Văn bản nối của mọi phần tử con (bỏ qua namespace). */
export function textOf(doc: XmlDocument | XmlElement, ns: string, local: string): string[] {
  return els(doc, ns, local).map((e) => e.textContent ?? '');
}
