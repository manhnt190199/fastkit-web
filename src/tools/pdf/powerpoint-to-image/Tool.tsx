/**
 * PowerPoint sang JPG/PNG. Dùng lại đường chuyển PowerPoint sang PDF (src/lib/office): chế độ nhanh dựng .pptx bằng
 * pptx-preview rồi chụp từng slide (../powerpoint-to-pdf/convert.ts, bỏ slide ẩn, giữ thứ tự trình chiếu); file .ppt
 * hoặc khi cần sát bản gốc → chế độ chất lượng cao (LibreOffice). PDF trung gian → ảnh từng slide
 * (src/lib/office/ImageOutput.tsx).
 */
import type { ToolProps } from '@/ui/types';
import { fmt } from '@/i18n';
import { OfficeTool, type LightConverter } from '@/lib/office/OfficeTool';
import { OfficeImages } from '@/lib/office/ImageOutput';
import { pptToPdf } from '../powerpoint-to-pdf/convert';

const T = {
  vi: {
    dropTitle: 'Kéo thả file PowerPoint (PPTX, PPT) cần xuất ra ảnh vào đây',
    render: 'Đang dựng các slide…',
    page: 'Đang chụp slide {n}/{total}…',
    save: 'Đang chuẩn bị ảnh…',
    pageWord: '-slide-',
    note: 'Chế độ nhanh dựng lại slide ngay trong trình duyệt rồi chụp thành ảnh (slide ẩn được bỏ qua). Hiệu ứng, video, một số hình vẽ phức tạp (SmartArt, WordArt) hoặc font máy bạn không có có thể hiển thị khác bản gốc.',
  },
  en: {
    dropTitle: 'Drop the PowerPoint file (PPTX, PPT) to export as images here',
    render: 'Rendering slides…',
    page: 'Capturing slide {n} of {total}…',
    save: 'Preparing images…',
    pageWord: '-slide-',
    note: 'Fast mode renders the slides in your browser and captures each one (hidden slides are skipped). Animations, video, some complex graphics (SmartArt, WordArt) and fonts missing on your device may look different from the original.',
  },
} as const;

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const convert: LightConverter = (file, report) =>
    pptToPdf(file, (v, s) =>
      report(v, s.k === 'render' ? L.render : s.k === 'page' ? fmt(L.page, { n: s.n, total: s.total }) : L.save),
    );
  return (
    <OfficeTool
      toolId={toolId}
      locale={locale}
      accept={['pptx', 'ppt']}
      dropTitle={L.dropTitle}
      convert={convert}
      note={L.note}
      renderResult={(r) => <OfficeImages locale={locale} result={r} storageKey="powerpoint-to-image:opts" pageWord={L.pageWord} />}
    />
  );
}
