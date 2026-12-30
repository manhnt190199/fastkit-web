import { useEffect, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { FileKind } from '@/tools/registry';
import type { CheckedFile } from '@/lib/security/validate-files';
import { Dropzone } from '@/ui/Dropzone';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { CopyButton } from '@/ui/CopyButton';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t } from '@/i18n';
import { formatBytes } from '@/lib/format';
import { readMetadata, type ImageMeta } from '@/lib/image/exif';
import {
  flashFired,
  formatBias,
  formatDate,
  formatDecimal,
  formatDms,
  formatExposure,
  formatF,
  formatFocal,
  isEmpty,
  parseExif,
  type ExifData,
  type ExifKind,
} from './logic';

const ACCEPT: FileKind[] = ['jpeg', 'png', 'webp'];

const T = {
  vi: {
    drop: 'Thả ảnh JPG, PNG hoặc WebP để xem thông tin EXIF',
    reading: 'Đang đọc…',
    file: 'Tệp',
    camera: 'Máy chụp & ống kính',
    shot: 'Thông số chụp',
    time: 'Thời gian',
    location: 'Vị trí GPS',
    other: 'Thông tin khác',
    make: 'Hãng',
    model: 'Máy',
    lens: 'Ống kính',
    serial: 'Số sê-ri thân máy',
    exposure: 'Tốc độ màn trập',
    aperture: 'Khẩu độ',
    iso: 'ISO',
    focal: 'Tiêu cự',
    focal35: 'Tiêu cự quy đổi 35 mm',
    bias: 'Bù sáng',
    flash: 'Đèn flash',
    flashOn: 'Có nháy',
    flashOff: 'Không nháy',
    taken: 'Thời điểm chụp',
    modified: 'Thời điểm sửa',
    gpsTime: 'Giờ GPS',
    coords: 'Toạ độ (thập phân)',
    dms: 'Toạ độ (độ phút giây)',
    altitude: 'Độ cao',
    orientation: 'Hướng xoay',
    software: 'Phần mềm',
    artist: 'Tác giả',
    copyright: 'Bản quyền',
    description: 'Mô tả',
    pixels: 'Kích thước ghi trong EXIF',
    size: 'Dung lượng',
    extra: 'Khối metadata khác',
    gpsWarn:
      'Ảnh này chứa vị trí GPS — ai có file đều biết ảnh được chụp ở đâu (có thể là nhà bạn). Hãy xoá trước khi đăng lên mạng hoặc gửi cho người lạ.',
    gpsNoCoords: 'Ảnh có thư mục GPS nhưng không có toạ độ hợp lệ.',
    none: 'Không tìm thấy dữ liệu EXIF trong ảnh này. Ảnh có thể đã được xoá metadata (nhiều mạng xã hội tự làm việc này) hoặc được lưu từ phần mềm không ghi EXIF.',
    strip: 'Xoá EXIF và vị trí khỏi ảnh',
    stripHref: '/xoa-exif-anh',
    another: 'Xem ảnh khác',
    copyAll: 'Sao chép tất cả',
    ori: {
      1: 'Bình thường',
      2: 'Lật ngang',
      3: 'Xoay 180°',
      4: 'Lật dọc',
      5: 'Lật ngang + xoay 270°',
      6: 'Xoay 90° theo chiều kim đồng hồ',
      7: 'Lật ngang + xoay 90°',
      8: 'Xoay 270° theo chiều kim đồng hồ',
    } as Record<number, string>,
    yes: 'Có',
  },
  en: {
    drop: 'Drop a JPG, PNG or WebP image to view its EXIF data',
    reading: 'Reading…',
    file: 'File',
    camera: 'Camera & lens',
    shot: 'Exposure',
    time: 'Date & time',
    location: 'GPS location',
    other: 'Other info',
    make: 'Make',
    model: 'Model',
    lens: 'Lens',
    serial: 'Body serial number',
    exposure: 'Shutter speed',
    aperture: 'Aperture',
    iso: 'ISO',
    focal: 'Focal length',
    focal35: '35 mm equivalent',
    bias: 'Exposure compensation',
    flash: 'Flash',
    flashOn: 'Fired',
    flashOff: 'Did not fire',
    taken: 'Taken',
    modified: 'Modified',
    gpsTime: 'GPS time',
    coords: 'Coordinates (decimal)',
    dms: 'Coordinates (DMS)',
    altitude: 'Altitude',
    orientation: 'Orientation',
    software: 'Software',
    artist: 'Artist',
    copyright: 'Copyright',
    description: 'Description',
    pixels: 'Size stored in EXIF',
    size: 'File size',
    extra: 'Other metadata blocks',
    gpsWarn:
      'This photo contains a GPS location — anyone with the file can see where it was taken (possibly your home). Remove it before posting online or sending it to strangers.',
    gpsNoCoords: 'The photo has a GPS section but no valid coordinates.',
    none: 'No EXIF data found in this image. It may have been stripped already (many social networks do this) or saved by software that does not write EXIF.',
    strip: 'Remove EXIF and location',
    stripHref: '/en/remove-exif',
    another: 'View another image',
    copyAll: 'Copy all',
    ori: {
      1: 'Normal',
      2: 'Mirrored horizontally',
      3: 'Rotated 180°',
      4: 'Mirrored vertically',
      5: 'Mirrored + rotated 270°',
      6: 'Rotated 90° clockwise',
      7: 'Mirrored + rotated 90°',
      8: 'Rotated 270° clockwise',
    } as Record<number, string>,
    yes: 'Yes',
  },
} as const;

type Row = [string, string | undefined];

interface State {
  cf: CheckedFile;
  url: string;
  exif: ExifData | null;
  meta: ImageMeta | null;
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const [st, setSt] = useState<State | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => () => st && URL.revokeObjectURL(st.url), [st]);

  const open = async (files: CheckedFile[]) => {
    const cf = files[0];
    if (!cf) return;
    setBusy(true);
    setError(null);
    try {
      const b = new Uint8Array(await cf.file.arrayBuffer());
      const kind = cf.kind as ExifKind;
      const exif = parseExif(b, kind);
      let meta: ImageMeta | null = null;
      try {
        meta = readMetadata(b, kind);
      } catch {
        meta = null;
      }
      setSt({ cf, url: URL.createObjectURL(cf.file), exif, meta });
    } catch (e) {
      setError(describeError(e, ui, cf.file.name));
    } finally {
      setBusy(false);
    }
  };

  if (!st) {
    return (
      <div class="space-y-3">
        <Dropzone locale={locale} accept={ACCEPT} onFiles={open} toolId={toolId} paste title={L.drop} disabled={busy} />
        {busy && <p class="hint">{L.reading}</p>}
        <ErrorMessage messages={error} />
      </div>
    );
  }

  const d = st.exif;
  const m = st.meta;
  const extra = m ? [m.xmp && 'XMP', m.iptc && 'IPTC', m.comment && 'Comment', ...m.textKeys, ...m.other].filter(Boolean).join(', ') : '';

  const groups: { title: string; rows: Row[] }[] = d
    ? [
        {
          title: L.camera,
          rows: [
            [L.make, d.make],
            [L.model, d.model],
            [L.lens, [d.lensMake && !d.lens?.startsWith(d.lensMake) ? d.lensMake : '', d.lens].filter(Boolean).join(' ') || undefined],
            [L.serial, d.serial],
          ],
        },
        {
          title: L.shot,
          rows: [
            [L.exposure, d.exposureTime ? formatExposure(d.exposureTime) : undefined],
            [L.aperture, d.fNumber ? formatF(d.fNumber) : undefined],
            [L.iso, d.iso ? String(d.iso) : undefined],
            [L.focal, d.focalLength ? formatFocal(d.focalLength) : undefined],
            [L.focal35, d.focal35 ? `${d.focal35} mm` : undefined],
            [L.bias, d.exposureBias != null && d.exposureBias !== 0 ? formatBias(d.exposureBias) : undefined],
            [L.flash, d.flash != null ? (flashFired(d.flash) ? L.flashOn : L.flashOff) : undefined],
          ],
        },
        {
          title: L.time,
          rows: [
            [L.taken, formatDate(d.dateTimeOriginal, d.offsetTime)],
            [L.modified, d.dateTime !== d.dateTimeOriginal ? formatDate(d.dateTime) : undefined],
            [L.gpsTime, d.gpsTime],
          ],
        },
        {
          title: L.location,
          rows: d.gps
            ? [
                [L.coords, formatDecimal(d.gps)],
                [L.dms, formatDms(d.gps)],
                [L.altitude, d.gps.alt != null ? `${Math.round(d.gps.alt)} m` : undefined],
              ]
            : [],
        },
        {
          title: L.other,
          rows: [
            [L.orientation, d.orientation ? (L.ori[d.orientation] ?? String(d.orientation)) : undefined],
            [L.software, d.software],
            [L.artist, d.artist],
            [L.copyright, d.copyright],
            [L.description, d.description],
            [L.pixels, d.width && d.height ? `${d.width} × ${d.height}` : undefined],
          ],
        },
      ]
    : [];
  const visible = groups.map((g) => ({ ...g, rows: g.rows.filter((r) => r[1]) })).filter((g) => g.rows.length);
  const allText = [
    `${L.file}: ${st.cf.file.name}`,
    ...visible.flatMap((g) => [`\n[${g.title}]`, ...g.rows.map(([k, v]) => `${k}: ${v}`)]),
  ].join('\n');

  return (
    <div class="space-y-6">
      <div class="card flex flex-wrap items-center gap-4 p-4">
        <img src={st.url} alt={st.cf.file.name} width={st.cf.width ?? 96} height={st.cf.height ?? 96} class="h-24 w-24 shrink-0 rounded-lg object-cover" />
        <div class="min-w-0 flex-1">
          <p class="truncate font-semibold">{st.cf.file.name}</p>
          <p class="text-muted text-sm">
            {st.cf.width && st.cf.height ? `${st.cf.width} × ${st.cf.height} px · ` : ''}
            {formatBytes(st.cf.file.size, locale)}
          </p>
          {extra && (
            <p class="text-muted text-sm">
              {L.extra}: {extra}
            </p>
          )}
        </div>
      </div>

      {d?.gpsPresent && (
        <div class="alert-warning" role="note">
          <Icon name="alert" class="mt-0.5 shrink-0" />
          <p>{d.gps ? L.gpsWarn : L.gpsNoCoords}</p>
        </div>
      )}

      {!d || isEmpty(d) ? (
        <p class="alert-info">{L.none}</p>
      ) : (
        <div class="grid gap-4 md:grid-cols-2">
          {visible.map((g) => (
            <section key={g.title} class="card p-4">
              <h2 class="mb-2 font-semibold">{g.title}</h2>
              <dl class="divide-line divide-y text-sm">
                {g.rows.map(([k, v]) => (
                  <div key={k} class="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-2 py-1.5">
                    <dt class="text-muted">{k}</dt>
                    <dd class="font-semibold break-words">{v}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      )}

      <div class="flex flex-wrap gap-2">
        <a class="btn-primary" href={L.stripHref}>
          <Icon name="shield" />
          {L.strip}
        </a>
        {visible.length > 0 && <CopyButton text={allText} locale={locale} label={L.copyAll} />}
        <button type="button" class="btn-ghost" onClick={() => setSt(null)}>
          {L.another}
        </button>
      </div>
    </div>
  );
}
