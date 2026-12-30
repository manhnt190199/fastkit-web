/**
 * PowerPoint (.pptx) → PDF, chế độ nhanh:
 * 1. Đọc khổ slide, thứ tự trình chiếu và slide ẩn từ presentation.xml (./logic.ts).
 * 2. pptx-preview dựng TẤT CẢ slide thành HTML (mỗi slide là ".pptx-preview-slide-wrapper-<i>") trong vùng ngoài
 *    màn hình, ở kích thước thật (1 pt của slide = 4/3 px). Ảnh là data: URL; biểu đồ vẽ bằng ECharts (SVG).
 * 3. Chụp từng slide bằng html2canvas-pro → JPEG → mỗi trang PDF đúng khổ slide.
 * Hạn chế: PDF là ảnh; hiệu ứng/chuyển cảnh, video, SmartArt phức tạp, font không có trên máy có thể khác bản gốc.
 */
import { OfficeError, assertUnzippedSize } from '@/lib/office/zip';
import { canvasToJpeg, captureElement, createStage, ImagePdf, waitForAssets } from '@/lib/office/capture';
import { yieldToUI } from '@/lib/pdf/pdfjs';
import { LIMITS } from '@/config/limits';
import { captureOrder, readPresentation } from './logic';

export type PptStage = { k: 'render' } | { k: 'page'; n: number; total: number } | { k: 'save' };

export async function pptToPdf(
  file: File,
  report: (v: number | undefined, stage: PptStage) => void,
): Promise<{ bytes: Uint8Array; pages: number }> {
  const buf = await file.arrayBuffer();
  const data = new Uint8Array(buf);
  assertUnzippedSize(data);
  const pres = readPresentation(data);
  report(undefined, { k: 'render' });
  const { init } = await import('pptx-preview');
  // stage: nơi dựng tất cả slide; shot: khung chụp, mỗi lần chỉ chứa một slide (html2canvas chỉ sao chép khung này)
  const stage = createStage();
  const shot = createStage();
  const host = document.createElement('div');
  stage.appendChild(host);
  // Dựng ở "kích thước thật": độ rộng px = độ rộng pt × 4/3
  const widthPx = Math.round((pres.widthPt * 4) / 3);
  const previewer = init(host, { width: widthPx });
  try {
    try {
      await previewer.preview(buf.slice(0));
    } catch (e) {
      if (e instanceof RangeError) throw new OfficeError('tooLarge');
      throw new OfficeError('corrupt', String((e as Error)?.message ?? e));
    }
    await waitForAssets(stage);
    // Biểu đồ được khởi tạo sau một nhịp và có hiệu ứng xuất hiện ~1 giây → chờ cho vẽ xong
    if (stage.querySelector('.chart-node, .smart-chart-diagram'))
      await new Promise((r) => setTimeout(r, 1500));

    const rendered = (previewer.pptx?.slides ?? []).map((s) => s.name);
    const order = captureOrder(rendered, pres);
    if (!order.length) throw new OfficeError('empty');
    if (order.length > LIMITS.maxPdfPages) throw new OfficeError('tooLarge', 'pages');

    const pdf = new ImagePdf();
    for (let n = 0; n < order.length; n++) {
      report(n / order.length, { k: 'page', n: n + 1, total: order.length });
      const el = host.querySelector<HTMLElement>(`.pptx-preview-slide-wrapper-${order[n]}`);
      if (!el) continue;
      shot.appendChild(el);
      let canvas: HTMLCanvasElement;
      try {
        canvas = await captureElement(el, shot, 2);
      } finally {
        el.remove();
      }
      await pdf.add(await canvasToJpeg(canvas, 0.9), pres.widthPt, pres.heightPt);
      await yieldToUI();
    }
    if (!pdf.pages) throw new OfficeError('render');
    report(undefined, { k: 'save' });
    const bytes = await pdf.save(file.name.replace(/\.[^.]+$/, ''));
    return { bytes, pages: pdf.pages };
  } finally {
    try {
      previewer.destroy();
    } catch {
      /* bỏ qua */
    }
    stage.remove();
    shot.remove();
  }
}
