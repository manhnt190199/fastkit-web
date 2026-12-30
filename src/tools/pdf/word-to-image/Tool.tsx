/**
 * Word sang JPG/PNG. Dùng lại toàn bộ đường chuyển Word sang PDF (src/lib/office): chế độ nhanh dựng .docx bằng
 * docx-preview rồi chụp từng trang (../word-to-pdf/convert.ts); file .doc hoặc khi cần sát bản gốc → chế độ chất lượng
 * cao (LibreOffice trong trình duyệt). PDF trung gian được render thành ảnh từng trang (src/lib/office/ImageOutput.tsx).
 * Biến thể "doc-jpg" (/doc-sang-jpg): mở sẵn định dạng JPG và nhấn mạnh file .doc.
 */
import type { ToolProps } from '@/ui/types';
import { fmt } from '@/i18n';
import { OfficeTool, type LightConverter } from '@/lib/office/OfficeTool';
import { OfficeImages } from '@/lib/office/ImageOutput';
import { Icon } from '@/ui/Icon';
import { wordToPdf } from '../word-to-pdf/convert';

const T = {
  vi: {
    dropTitle: 'Kéo thả file Word (DOCX, DOC) cần chuyển thành ảnh vào đây',
    dropTitleDoc: 'Kéo thả file Word .doc (hoặc .docx) cần chuyển sang JPG vào đây',
    docHint:
      'File .doc (Word 97–2003) được chuyển bằng chế độ chất lượng cao (LibreOffice chạy trong trình duyệt), chỉ có trên máy tính. File .docx chạy được cả trên điện thoại.',
    render: 'Đang dựng tài liệu…',
    page: 'Đang chụp trang {n}/{total}…',
    save: 'Đang chuẩn bị ảnh…',
    pageWord: '-trang-',
    note: 'Chế độ nhanh dựng lại tài liệu ngay trong trình duyệt rồi chụp từng trang: font máy bạn không có được thay bằng font gần giống nên vị trí ngắt dòng, ngắt trang có thể lệch đôi chút so với Word.',
  },
  en: {
    dropTitle: 'Drop the Word file (DOCX, DOC) to convert to images here',
    dropTitleDoc: 'Drop the Word .doc (or .docx) file to convert to JPG here',
    docHint:
      '.doc files (Word 97–2003) are converted with high-quality mode (LibreOffice running in your browser), available on computers only. .docx files also work on phones.',
    render: 'Rendering the document…',
    page: 'Capturing page {n} of {total}…',
    save: 'Preparing images…',
    pageWord: '-page-',
    note: 'Fast mode renders the document in your browser and captures each page: fonts missing on your device are replaced with similar ones, so line and page breaks may differ slightly from Word.',
  },
} as const;

export default function Tool({ toolId, locale, variant }: ToolProps) {
  const L = T[locale];
  const doc = variant === 'doc-jpg';
  const convert: LightConverter = (file, report) =>
    wordToPdf(file, (v, s) =>
      report(v, s.k === 'render' ? L.render : s.k === 'page' ? fmt(L.page, { n: s.n, total: s.total }) : L.save),
    );
  return (
    <OfficeTool
      toolId={toolId}
      locale={locale}
      accept={['docx', 'doc']}
      dropTitle={doc ? L.dropTitleDoc : L.dropTitle}
      convert={convert}
      note={L.note}
      dropHint={
        doc && (
          <p class="alert-info">
            <Icon name="info" class="mt-0.5 shrink-0" />
            <span>{L.docHint}</span>
          </p>
        )
      }
      renderResult={(r) => (
        <OfficeImages
          locale={locale}
          result={r}
          storageKey="word-to-image:opts"
          pageWord={L.pageWord}
          forceFormat={doc ? 'jpeg' : undefined}
        />
      )}
    />
  );
}
