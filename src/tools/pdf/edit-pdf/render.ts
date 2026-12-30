/**
 * Sửa PDF — vẽ các đối tượng (chữ, ảnh, hình, nét vẽ, tô sáng) vào nội dung trang bằng pdf-lib.
 * Chạy trong worker của bộ công cụ PDF (src/lib/pdf-kit/ops.ts, op 'edit') và trong Node (test).
 * Toạ độ lớp phủ → user space qua logic.ts (xử lý /Rotate và CropBox lệch gốc).
 */
import {
  BlendMode,
  LineCapStyle,
  LineJoinStyle,
  degrees,
  popGraphicsState,
  pushGraphicsState,
  rgb,
  setLineJoin,
  type PDFDocument,
  type PDFFont,
  type PDFImage,
  type PDFPage,
} from '@cantoo/pdf-lib';
import { cleanText, hexToRgb01, safeForFont } from '@/lib/pdf-kit/font';
import {
  HIGHLIGHT_OPACITY,
  arrowHead,
  effectiveBox,
  imageOrigin,
  pageGeom,
  polygonPath,
  rectToPdf,
  sanitizeObjects,
  simplify,
  smoothPath,
  textLineOrigin,
  toPdf,
  toPts,
  type EditObj,
  type PageGeom,
  type Pt,
} from './logic';

/** Các hàm do ops.ts cung cấp (bọc nội dung gốc, nhúng ảnh/font với mã lỗi chung của bộ công cụ). */
export interface EditHelpers {
  prepare: (page: PDFPage) => void;
  image: (bytes: ArrayBuffer) => Promise<PDFImage>;
  font: (bold: boolean) => Promise<PDFFont>;
}

function color(hex: string) {
  const [r, g, b] = hexToRgb01(hex);
  return rgb(r, g, b);
}

export function geomOf(page: PDFPage): PageGeom {
  const media = page.getMediaBox();
  // getCropBox() của pdf-lib trả MediaBox nếu không có CropBox
  return pageGeom(effectiveBox(media, page.getCropBox()), page.getRotation().angle);
}

/**
 * Đường SVG cho drawSvgPath với gốc (0, 0): pdf-lib lật trục y của đường SVG (scale 1, -1),
 * nên đổi điểm sang user space rồi đảo dấu y.
 */
function pdfPath(g: PageGeom, pts: readonly Pt[], closed: boolean): string {
  const user = pts.map((p) => {
    const q = toPdf(g, p.x, p.y);
    return { x: q.x, y: -q.y };
  });
  return closed ? polygonPath(user) : smoothPath(user);
}

/** Vẽ đường (nét tròn đầu, tròn góc) — bọc q…Q để kiểu nối nét không ảnh hưởng phần sau. */
function strokePath(page: PDFPage, d: string, hex: string, width: number) {
  page.pushOperators(pushGraphicsState(), setLineJoin(LineJoinStyle.Round));
  page.drawSvgPath(d, { x: 0, y: 0, borderColor: color(hex), borderWidth: width, borderLineCap: LineCapStyle.Round });
  page.pushOperators(popGraphicsState());
}

function drawLine(page: PDFPage, g: PageGeom, a: Pt, b: Pt, hex: string, width: number) {
  page.drawLine({ start: toPdf(g, a.x, a.y), end: toPdf(g, b.x, b.y), thickness: width, color: color(hex), lineCap: LineCapStyle.Round });
}

/**
 * Vẽ toàn bộ đối tượng (đã được kiểm tra lại bằng sanitizeObjects) theo đúng thứ tự (đối tượng sau nằm trên).
 * Trả về số trang có thay đổi.
 */
export async function drawEdits(
  doc: PDFDocument,
  rawObjects: unknown,
  images: readonly ArrayBuffer[],
  h: EditHelpers,
  progress: (v: number) => void = () => undefined,
): Promise<number> {
  const pages = doc.getPages();
  const objects: EditObj[] = sanitizeObjects(rawObjects, pages.length, images.length);
  const embedded = new Map<number, PDFImage>();
  const geoms = new Map<number, PageGeom>();
  const touched = new Set<number>();

  for (let k = 0; k < objects.length; k++) {
    const o = objects[k]!;
    const page = pages[o.page]!;
    let g = geoms.get(o.page);
    if (!g) {
      g = geomOf(page);
      geoms.set(o.page, g);
      h.prepare(page);
    }
    touched.add(o.page);

    switch (o.type) {
      case 'text': {
        const font = await h.font(o.bold);
        const lines = safeForFont(font, cleanText(o.text)).split('\n');
        lines.forEach((line, i) => {
          if (!line.trim()) return;
          const p = textLineOrigin(g, o.x, o.y, o.size, i);
          page.drawText(line, { x: p.x, y: p.y, size: o.size, font, color: color(o.color), rotate: degrees(g.rot) });
        });
        break;
      }
      case 'image': {
        let img = embedded.get(o.img);
        if (!img) {
          img = await h.image(images[o.img]!);
          embedded.set(o.img, img);
        }
        const p = imageOrigin(g, o);
        page.drawImage(img, { x: p.x, y: p.y, width: o.w, height: o.h, rotate: degrees(g.rot) });
        break;
      }
      case 'rect': {
        const r = rectToPdf(g, o);
        page.drawRectangle({
          ...r,
          color: o.fill ? color(o.fill) : undefined,
          borderColor: o.strokeWidth > 0 ? color(o.stroke) : undefined,
          borderWidth: o.strokeWidth > 0 ? o.strokeWidth : 0,
        });
        break;
      }
      case 'highlight': {
        page.drawRectangle({ ...rectToPdf(g, o), color: color(o.color), opacity: HIGHLIGHT_OPACITY, blendMode: BlendMode.Multiply });
        break;
      }
      case 'line':
      case 'arrow': {
        const a = { x: o.x1, y: o.y1 };
        const b = { x: o.x2, y: o.y2 };
        const head = o.type === 'arrow' ? arrowHead(a.x, a.y, b.x, b.y, o.width) : null;
        if (head) {
          drawLine(page, g, a, head.base, o.color, o.width);
          page.drawSvgPath(pdfPath(g, [head.tip, head.left, head.right], true), { x: 0, y: 0, color: color(o.color) });
        } else {
          drawLine(page, g, a, b, o.color, o.width);
        }
        break;
      }
      case 'pen': {
        const pts = simplify(toPts(o.pts), 0.15);
        if (pts.length) strokePath(page, pdfPath(g, pts, false), o.color, o.width);
        break;
      }
    }
    progress(((k + 1) / objects.length) * 0.75);
  }
  return touched.size;
}
