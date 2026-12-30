/** Logic thuần của công cụ Xoá EXIF: mô tả những gì tìm thấy trong ảnh. */
import { formatExifDate, type ImageMeta } from '@/lib/image/exif';
import type { Locale } from '@/tools/registry';

export interface Finding {
  /** 'gps' = nhạy cảm nhất (vị trí), 'warn' = thông tin cá nhân/thiết bị, 'info' = kỹ thuật. */
  level: 'gps' | 'warn' | 'info';
  label: string;
  value?: string;
}

const L = {
  vi: {
    gps: 'Vị trí GPS',
    gpsNoCoord: 'Có dữ liệu GPS (không đọc được toạ độ)',
    camera: 'Máy chụp',
    lens: 'Ống kính',
    date: 'Ngày chụp',
    software: 'Phần mềm',
    artist: 'Tác giả',
    copyright: 'Bản quyền',
    exif: 'Khối EXIF',
    xmp: 'XMP (thông tin chỉnh sửa, mô tả)',
    iptc: 'IPTC/Photoshop (tác giả, chú thích)',
    comment: 'Ghi chú trong file',
    text: 'Văn bản PNG',
    other: 'Khối dữ liệu khác',
    orientation: 'Hướng xoay',
    orientationValue: 'Có (giá trị {o})',
  },
  en: {
    gps: 'GPS location',
    gpsNoCoord: 'GPS data present (coordinates unreadable)',
    camera: 'Camera',
    lens: 'Lens',
    date: 'Date taken',
    software: 'Software',
    artist: 'Author',
    copyright: 'Copyright',
    exif: 'EXIF block',
    xmp: 'XMP (editing history, descriptions)',
    iptc: 'IPTC/Photoshop (author, captions)',
    comment: 'Embedded comment',
    text: 'PNG text',
    other: 'Other data blocks',
    orientation: 'Orientation',
    orientationValue: 'Set (value {o})',
  },
} as const;

const OTHER_NAMES: Record<string, string> = {
  MPF: 'MPF',
  trailer: 'preview/extra image',
  tIME: 'tIME',
  JFXX: 'JFXX thumbnail',
};

/** Danh sách phát hiện để hiển thị (thứ tự: GPS → thiết bị/ngày → kỹ thuật). */
export function describeMeta(m: ImageMeta, locale: Locale): Finding[] {
  const t = L[locale];
  const out: Finding[] = [];
  if (m.gps)
    out.push({ level: 'gps', label: t.gps, value: `${m.gps.lat.toFixed(6)}, ${m.gps.lon.toFixed(6)}` });
  else if (m.gpsPresent) out.push({ level: 'gps', label: t.gpsNoCoord });
  // "Canon" + "Canon EOS R6" → "Canon EOS R6"
  const camera = [m.make, m.model]
    .filter(Boolean)
    .join(' ')
    .replace(/^(\S+) \1 /, '$1 ');
  if (camera) out.push({ level: 'warn', label: t.camera, value: camera });
  if (m.lens) out.push({ level: 'warn', label: t.lens, value: m.lens });
  const date = formatExifDate(m.dateTime);
  if (date) out.push({ level: 'warn', label: t.date, value: date });
  if (m.software) out.push({ level: 'warn', label: t.software, value: m.software });
  if (m.artist) out.push({ level: 'warn', label: t.artist, value: m.artist });
  if (m.copyright) out.push({ level: 'warn', label: t.copyright, value: m.copyright });
  if (m.exif && !out.length) out.push({ level: 'info', label: t.exif });
  if (m.xmp) out.push({ level: 'warn', label: t.xmp });
  if (m.iptc) out.push({ level: 'warn', label: t.iptc });
  if (m.comment) out.push({ level: 'info', label: t.comment });
  if (m.textKeys.length) out.push({ level: 'info', label: t.text, value: m.textKeys.slice(0, 8).join(', ') });
  const other = [...new Set(m.other)].map((o) => OTHER_NAMES[o] ?? o);
  if (other.length) out.push({ level: 'info', label: t.other, value: other.join(', ') });
  if (m.orientation !== 1)
    out.push({
      level: 'info',
      label: t.orientation,
      value: t.orientationValue.replace('{o}', String(m.orientation)),
    });
  return out;
}

/** Sau khi xoá: chỉ còn tối đa thẻ Orientation → coi là sạch. */
export function isClean(m: ImageMeta): boolean {
  return (
    !m.gpsPresent &&
    !m.make &&
    !m.model &&
    !m.dateTime &&
    !m.software &&
    !m.xmp &&
    !m.iptc &&
    !m.comment &&
    !m.textKeys.length &&
    !m.artist &&
    !m.copyright &&
    !m.lens
  );
}
