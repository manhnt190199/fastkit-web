/**
 * PowerPoint sang PDF. Chế độ nhanh (mặc định, mọi thiết bị): dựng slide .pptx bằng pptx-preview rồi chụp từng slide
 * (./convert.ts), bỏ slide ẩn, giữ thứ tự trình chiếu. File .ppt (97–2003) hoặc khi muốn sát bản gốc hơn:
 * chế độ chất lượng cao bằng LibreOffice chạy trong trình duyệt (src/lib/office/HqMode.tsx).
 */
import type { ToolProps } from '@/ui/types';
import { fmt } from '@/i18n';
import { OfficeTool, type LightConverter } from '@/lib/office/OfficeTool';
import { OFFICE_T } from '@/lib/office/strings';
import { pptToPdf } from './convert';

const T = {
  vi: {
    dropTitle: 'Kéo thả file PowerPoint (PPTX, PPT) cần chuyển sang PDF vào đây',
    render: 'Đang dựng các slide…',
    page: 'Đang tạo slide {n}/{total}…',
    note: 'Chế độ nhanh dựng lại slide ngay trong trình duyệt rồi chụp thành ảnh, mỗi slide một trang (slide ẩn được bỏ qua). Chữ trong PDF không chọn được; hiệu ứng, video và một số hình vẽ phức tạp (SmartArt, WordArt) hoặc font máy bạn không có có thể hiển thị khác bản gốc.',
  },
  en: {
    dropTitle: 'Drop the PowerPoint file (PPTX, PPT) to convert to PDF here',
    render: 'Rendering slides…',
    page: 'Creating slide {n} of {total}…',
    note: 'Fast mode renders the slides in your browser and captures each one as an image, one slide per page (hidden slides are skipped). Text in the PDF is not selectable; animations, video, some complex graphics (SmartArt, WordArt) and fonts missing on your device may look different from the original.',
  },
} as const;

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const convert: LightConverter = (file, report) =>
    pptToPdf(file, (v, s) =>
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
      accept={['pptx', 'ppt']}
      dropTitle={L.dropTitle}
      convert={convert}
      note={L.note}
    />
  );
}
