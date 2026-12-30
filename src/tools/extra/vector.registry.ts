/**
 * Công cụ vector (nhóm "image"): ảnh → SVG, ảnh → DXF, SVG → PDF. Mục registry (gộp vào TOOLS trong ../registry.ts).
 * Trang biến thể của công cụ CŨ (Đổi định dạng ảnh, HEIC) khai báo trong ../registry.ts.
 */
import type { FileKind, Tool } from '../registry';

const D = '2026-12-09';
const RASTER: FileKind[] = ['jpeg', 'png', 'webp', 'gif', 'bmp', 'avif'];
const pair = (from: string, to: string) => ({
  key: `${from}-${to}`,
  slug: { vi: `${from}-sang-${to}`, en: `${from}-to-${to}` },
  label: { vi: `${from.toUpperCase()} → ${to.toUpperCase()}`, en: `${from.toUpperCase()} → ${to.toUpperCase()}` },
});

export const TOOLS_VECTOR: Tool[] = [
  {
    id: 'image-to-svg',
    category: 'image',
    icon: 'vc-svg',
    slug: { vi: 'anh-sang-svg', en: 'image-to-svg' },
    name: { vi: 'Chuyển ảnh sang SVG', en: 'Image to SVG' },
    short: {
      vi: 'Vẽ lại logo, hình PNG, JPG thành vector SVG, phóng to không vỡ.',
      en: 'Trace PNG/JPG logos and drawings into scalable SVG vectors.',
    },
    keywords: {
      vi: ['vector hoa anh', 'png sang svg', 'jpg sang svg', 'chuyen logo sang vector', 'trace anh'],
      en: ['png to svg', 'jpg to svg', 'vectorize image', 'image tracer', 'raster to vector'],
    },
    accepts: RASTER,
    updated: D,
    related: ['image-to-dxf', 'svg-to-png', 'svg-to-pdf'],
    variants: [pair('png', 'svg'), pair('jpg', 'svg')],
  },
  {
    id: 'image-to-dxf',
    category: 'image',
    icon: 'vc-dxf',
    slug: { vi: 'anh-sang-dxf', en: 'image-to-dxf' },
    name: { vi: 'Chuyển ảnh sang DXF', en: 'Image to DXF' },
    short: {
      vi: 'Chuyển logo, bản vẽ JPG, PNG sang DXF cho AutoCAD, máy CNC, laser.',
      en: 'Turn JPG/PNG logos and drawings into DXF for CAD, CNC and laser.',
    },
    keywords: {
      vi: ['jpg sang dxf', 'png sang dxf', 'anh sang autocad', 'file cat cnc', 'file khac laser'],
      en: ['jpg to dxf', 'png to dxf', 'image to cad', 'cnc dxf', 'laser cutting dxf'],
    },
    accepts: RASTER,
    updated: D,
    related: ['image-to-svg', 'remove-white-background'],
    variants: [pair('jpg', 'dxf'), pair('png', 'dxf')],
  },
  {
    id: 'svg-to-pdf',
    category: 'image',
    icon: 'vc-svg-pdf',
    slug: { vi: 'svg-sang-pdf', en: 'svg-to-pdf' },
    name: { vi: 'Chuyển SVG sang PDF', en: 'SVG to PDF' },
    short: {
      vi: 'Đổi file SVG thành PDF giữ nguyên nét vector, in sắc nét mọi cỡ.',
      en: 'Convert SVG to a PDF that keeps vector paths sharp at any size.',
    },
    keywords: {
      vi: ['svg sang pdf', 'in file svg', 'vector sang pdf'],
      en: ['svg to pdf', 'convert svg', 'vector to pdf'],
    },
    accepts: ['svg'],
    updated: D,
    related: ['svg-to-png', 'image-to-svg', 'image-to-pdf'],
  },
];
