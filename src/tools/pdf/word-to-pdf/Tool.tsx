/**
 * Word sang PDF. Chế độ nhanh (mặc định, mọi thiết bị): dựng .docx thành HTML bằng docx-preview rồi chụp từng trang
 * (./convert.ts). File .doc (Word 97–2003) hoặc khi muốn bố cục sát bản gốc hơn: chế độ chất lượng cao bằng LibreOffice
 * chạy trong trình duyệt (src/lib/office/HqMode.tsx).
 */
import type { ToolProps } from '@/ui/types';
import { fmt } from '@/i18n';
import { OfficeTool, type LightConverter } from '@/lib/office/OfficeTool';
import { OFFICE_T } from '@/lib/office/strings';
import { wordToPdf } from './convert';

const T = {
  vi: {
    dropTitle: 'Kéo thả file Word (DOCX, DOC) cần chuyển sang PDF vào đây',
    render: 'Đang dựng tài liệu…',
    page: 'Đang tạo trang {n}/{total}…',
    note: 'Chế độ nhanh dựng lại tài liệu ngay trong trình duyệt rồi chụp từng trang thành ảnh: chữ trong PDF không chọn/tìm được, font máy bạn không có sẽ được thay bằng font gần giống, nên vị trí ngắt trang có thể lệch đôi chút so với Word.',
  },
  en: {
    dropTitle: 'Drop the Word file (DOCX, DOC) to convert to PDF here',
    render: 'Rendering the document…',
    page: 'Creating page {n} of {total}…',
    note: 'Fast mode renders the document in your browser and captures each page as an image: text in the PDF is not selectable or searchable, fonts missing on your device are replaced with similar ones, so page breaks may differ slightly from Word.',
  },
} as const;

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const convert: LightConverter = (file, report) =>
    wordToPdf(file, (v, s) =>
      report(
        v,
        s.k === 'render'
          ? L.render
          : s.k === 'page'
            ? fmt(L.page, { n: s.n, total: s.total })
            : OFFICE_T[locale].building,
      ),
    );
  return (
    <OfficeTool
      toolId={toolId}
      locale={locale}
      accept={['docx', 'doc']}
      dropTitle={L.dropTitle}
      convert={convert}
      note={L.note}
    />
  );
}
