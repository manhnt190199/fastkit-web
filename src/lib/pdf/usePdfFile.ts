/**
 * Hook dùng chung cho công cụ nhận MỘT file PDF: đọc file, mở bằng pdf.js (đếm trang, thumbnail),
 * giữ ArrayBuffer gốc để gửi sang worker pdf-lib. Tự đóng tài liệu (closePdf) khi đổi file/unmount.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { CheckedFile } from '@/lib/security/validate-files';
import type { Locale } from '@/tools/registry';
import { closePdf, openPdfjs, type PDFDocumentProxy } from './pdfjs';
import { describePdfError } from './strings';

export interface OpenedPdf {
  file: File;
  buffer: ArrayBuffer;
  doc: PDFDocumentProxy;
  pages: number;
}

export function usePdfFile(locale: Locale) {
  const [pdf, setPdf] = useState<OpenedPdf | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const token = useRef(0);

  // Đóng tài liệu cũ khi đổi / unmount
  useEffect(() => {
    return () => {
      if (pdf) void closePdf(pdf.doc);
    };
  }, [pdf]);

  const open = async (files: CheckedFile[]) => {
    const f = files[0];
    if (!f) return;
    const my = ++token.current;
    setError(null);
    setLoading(true);
    setPdf(null);
    try {
      const buffer = await f.file.arrayBuffer();
      const doc = await openPdfjs(buffer);
      if (my !== token.current) {
        void closePdf(doc);
        return;
      }
      setPdf({ file: f.file, buffer, doc, pages: doc.numPages });
    } catch (e) {
      if (my === token.current) setError(describePdfError(e, locale, f.file.name));
    } finally {
      if (my === token.current) setLoading(false);
    }
  };

  const clear = () => {
    token.current++;
    setPdf(null);
    setError(null);
    setLoading(false);
  };

  return { pdf, loading, error, setError, open, clear };
}
