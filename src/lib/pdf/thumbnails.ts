/**
 * Ảnh thu nhỏ các trang PDF (pdf.js, main thread) — render lần lượt theo lô nhỏ, nhường luồng chính
 * giữa các trang để giao diện không bị treo với PDF nhiều trang. Mỗi trang xong gọi `page.cleanup()`.
 * Object URL của thumbnail được thu hồi khi đổi tài liệu hoặc unmount.
 */
import { useEffect, useState } from 'preact/hooks';
import { canvasBlob, releaseCanvas, renderPageToCanvas, yieldToUI, type PDFDocumentProxy } from './pdfjs';

/** Số trang render xong thì mới cập nhật giao diện một lần (giảm số lần re-render). */
const BATCH = 6;

export async function renderThumbnail(doc: PDFDocumentProxy, pageNumber: number, cssWidth: number): Promise<string> {
  const page = await doc.getPage(pageNumber);
  try {
    const vp = page.getViewport({ scale: 1 });
    const dpr = Math.min(2, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1);
    // Giới hạn cả chiều cao (trang rất dài) để canvas luôn nhỏ
    const scale = Math.min((cssWidth * dpr) / vp.width, (cssWidth * 2 * dpr) / vp.height);
    const canvas = await renderPageToCanvas(page, scale);
    try {
      const blob = await canvasBlob(canvas, 'image/jpeg', 0.8);
      return URL.createObjectURL(blob);
    } finally {
      releaseCanvas(canvas);
    }
  } finally {
    page.cleanup();
  }
}

/**
 * Trả về mảng URL thumbnail theo thứ tự trang gốc (undefined = chưa render xong / lỗi).
 * `failed` chứa các trang không render được (vẫn xử lý PDF bình thường, chỉ không có ảnh xem trước).
 */
export function usePdfThumbnails(doc: PDFDocumentProxy | null, cssWidth = 140) {
  const [urls, setUrls] = useState<(string | undefined)[]>([]);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!doc) {
      setUrls([]);
      setDone(false);
      return;
    }
    let alive = true;
    const list: (string | undefined)[] = new Array(doc.numPages).fill(undefined);
    setUrls(list.slice());
    setDone(false);
    (async () => {
      for (let i = 0; i < doc.numPages && alive; i++) {
        try {
          const url = await renderThumbnail(doc, i + 1, cssWidth);
          if (!alive) {
            URL.revokeObjectURL(url);
            break;
          }
          list[i] = url;
        } catch {
          // Trang lỗi hoặc tài liệu đã bị đóng: bỏ qua trang này
          if (!alive) break;
        }
        if ((i + 1) % BATCH === 0 || i === doc.numPages - 1) {
          setUrls(list.slice());
          await yieldToUI();
        }
      }
      if (alive) setDone(true);
    })();
    return () => {
      alive = false;
      for (const u of list) if (u) URL.revokeObjectURL(u);
    };
  }, [doc, cssWidth]);

  return { urls, done };
}
