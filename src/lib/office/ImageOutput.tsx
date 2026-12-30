/**
 * Kết quả dạng ẢNH cho Word/PowerPoint sang JPG/PNG: nhận PDF trung gian (chế độ nhanh: các trang đã chụp bằng
 * html2canvas; chất lượng cao: PDF của LibreOffice), render từng trang bằng pdf.js (luồng chính, lần lượt, nhường UI)
 * ra JPG/PNG ở độ phân giải chọn được. Đổi định dạng/độ phân giải → tạo lại ảnh (không phải chuyển lại tài liệu).
 * Tải từng ảnh hoặc tất cả dạng .zip.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Locale } from '@/tools/registry';
import { ProgressBar } from '@/ui/ProgressBar';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { ResultCard } from '@/lib/pdf/ResultCard';
import { ResultFiles, ZipButton, type OutFile } from '@/lib/pdf/ResultFiles';
import {
  canvasBlob,
  closePdf,
  openPdfjs,
  pageSizePt,
  releaseCanvas,
  renderPageToCanvas,
  yieldToUI,
} from '@/lib/pdf/pdfjs';
import { fitRenderSize } from '@/lib/pdf/render-size';
import { describePdfError } from '@/lib/pdf/strings';
import { Seg } from '@/lib/pdf-kit/ui';
import { useStoredOpts, pick } from '@/lib/pdf-kit/useStoredOpts';
import { withSuffix } from '@/lib/security/filename';
import { formatBytes } from '@/lib/format';
import { fmt } from '@/i18n';
import type { OfficePdfResult } from './OfficeTool';

export type ImageFormat = 'jpeg' | 'png';
export const IMAGE_DPIS = [96, 150, 300] as const;
export type ImageDpi = (typeof IMAGE_DPIS)[number];

export const IMAGE_T = {
  vi: {
    format: 'Định dạng ảnh',
    formatHint: 'JPG nhẹ, hợp để gửi qua tin nhắn/mạng xã hội. PNG nét hơn cho chữ và hình vẽ nhưng file lớn hơn.',
    dpi: 'Độ phân giải',
    dpiLabels: { 96: '96 DPI · màn hình', 150: '150 DPI · chuẩn', 300: '300 DPI · in ấn' },
    lightDpi:
      'Chế độ nhanh chụp trang ở khoảng 190 DPI, nên 300 DPI chỉ phóng to ảnh chứ không nét hơn. Cần ảnh in sắc nét, hãy dùng chế độ chất lượng cao.',
    rendering: 'Đang tạo ảnh {n}/{total}…',
    summary: '{count} ảnh {format} · tổng {size}',
    summaryHq: 'Chất lượng cao: {count} ảnh {format} · tổng {size}',
    reduced: 'Một số trang quá lớn nên được hạ xuống khoảng {dpi} DPI để không vượt giới hạn của trình duyệt.',
    zipSuffix: '-anh',
  },
  en: {
    format: 'Image format',
    formatHint: 'JPG is smaller and good for messaging and social media. PNG is sharper for text and drawings but larger.',
    dpi: 'Resolution',
    dpiLabels: { 96: '96 DPI · screen', 150: '150 DPI · standard', 300: '300 DPI · print' },
    lightDpi:
      'Fast mode captures pages at about 190 DPI, so 300 DPI only enlarges the images without adding detail. For sharp print images, use high-quality mode.',
    rendering: 'Creating image {n} of {total}…',
    summary: '{count} {format} images · {size} in total',
    summaryHq: 'High quality: {count} {format} images · {size} in total',
    reduced: 'Some pages were too large and were rendered at about {dpi} DPI to stay within browser limits.',
    zipSuffix: '-images',
  },
} as const;

interface Opts {
  format: ImageFormat;
  dpi: ImageDpi;
}

interface Props {
  locale: Locale;
  result: OfficePdfResult;
  /** Khoá lưu tuỳ chọn (localStorage). */
  storageKey: string;
  /** Chữ chèn vào tên file ảnh trước số thứ tự (VD "-trang-", "-slide-"). */
  pageWord: string;
  /** Định dạng ưu tiên (VD trang DOC → JPG luôn mở ở JPG). */
  forceFormat?: ImageFormat;
}

export function OfficeImages({ locale, result, storageKey, pageWord, forceFormat }: Props) {
  const L = IMAGE_T[locale];
  const [o, set] = useStoredOpts<Opts>(storageKey, (v) => ({
    format: forceFormat ?? pick(v.format, ['jpeg', 'png'] as const, 'jpeg'),
    dpi: IMAGE_DPIS.includes(v.dpi as ImageDpi) ? (v.dpi as ImageDpi) : 150,
  }));
  const [files, setFiles] = useState<OutFile[] | null>(null);
  const [progress, setProgress] = useState<{ n: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [minDpi, setMinDpi] = useState<number | null>(null);
  const urls = useRef<string[]>([]);
  const job = useRef(0);

  const revoke = () => {
    for (const u of urls.current) URL.revokeObjectURL(u);
    urls.current = [];
  };
  useEffect(
    () => () => {
      job.current++;
      revoke();
    },
    [],
  );

  // PDF mới hoặc đổi tuỳ chọn → tạo lại toàn bộ ảnh (huỷ lượt đang chạy)
  useEffect(() => {
    const id = ++job.current;
    const alive = () => job.current === id;
    setFiles(null);
    setError(null);
    setMinDpi(null);
    revoke();
    (async () => {
      const doc = await openPdfjs(new Uint8Array(await result.blob.arrayBuffer()));
      const out: OutFile[] = [];
      const mine: string[] = [];
      let lowest: number | null = null;
      try {
        const total = doc.numPages;
        const pad = Math.max(2, String(total).length);
        const ext = o.format === 'jpeg' ? 'jpg' : 'png';
        for (let n = 1; n <= total; n++) {
          if (!alive()) return;
          setProgress({ n, total });
          const page = await doc.getPage(n);
          try {
            const size = pageSizePt(page);
            const fit = fitRenderSize(size.width, size.height, o.dpi);
            if (fit.reduced) lowest = Math.min(lowest ?? Infinity, fit.dpi);
            const canvas = await renderPageToCanvas(page, fit.scale);
            try {
              const blob = await canvasBlob(canvas, o.format === 'jpeg' ? 'image/jpeg' : 'image/png', 0.92);
              const preview = URL.createObjectURL(blob);
              mine.push(preview);
              out.push({ name: withSuffix(result.file.name, `${pageWord}${String(n).padStart(pad, '0')}`, ext), blob, preview });
            } finally {
              releaseCanvas(canvas);
            }
          } finally {
            page.cleanup();
          }
          await yieldToUI();
        }
        if (!alive()) return;
        urls.current = mine;
        setMinDpi(lowest);
        setFiles(out);
      } finally {
        if (!alive()) for (const u of mine) URL.revokeObjectURL(u);
        await closePdf(doc);
      }
    })()
      .catch((e) => alive() && setError(describePdfError(e, locale, result.file.name)))
      .finally(() => alive() && setProgress(null));
  }, [result.blob, o.format, o.dpi]);

  const busy = !files && !error;
  const total = files?.reduce((s, f) => s + f.blob.size, 0) ?? 0;
  const one = files?.length === 1 ? files[0]! : null;
  const fmtName = o.format === 'jpeg' ? 'JPG' : 'PNG';

  const options = (
    <div class="grid gap-4 sm:grid-cols-2">
      <div>
        <Seg
          label={L.format}
          value={o.format}
          options={[
            { value: 'jpeg', label: 'JPG' },
            { value: 'png', label: 'PNG' },
          ]}
          onChange={(format) => set({ format })}
          disabled={busy}
        />
        <p class="hint mt-1">{L.formatHint}</p>
      </div>
      <div>
        <Seg
          label={L.dpi}
          value={o.dpi}
          options={IMAGE_DPIS.map((d) => ({ value: d, label: L.dpiLabels[d] }))}
          onChange={(dpi) => set({ dpi })}
          disabled={busy}
        />
        {result.mode === 'light' && o.dpi === 300 && <p class="hint mt-1">{L.lightDpi}</p>}
      </div>
    </div>
  );

  if (!files)
    return (
      <div class="card space-y-4 p-4 sm:p-5">
        {options}
        {progress && (
          <ProgressBar value={(progress.n - 1) / progress.total} label={fmt(L.rendering, { n: progress.n, total: progress.total })} />
        )}
        <ErrorMessage messages={error} />
      </div>
    );

  return (
    <ResultCard
      locale={locale}
      blob={one?.blob ?? null}
      filename={one?.name ?? ''}
      summary={fmt(result.mode === 'hq' ? L.summaryHq : L.summary, {
        count: files.length,
        format: fmtName,
        size: formatBytes(total, locale),
      })}
      onReset={result.onReset}
    >
      {options}
      {minDpi != null && (
        <p class="alert-info">
          <Icon name="info" class="mt-0.5 shrink-0" />
          <span>{fmt(L.reduced, { dpi: minDpi })}</span>
        </p>
      )}
      {!one && <ZipButton locale={locale} files={files} zipName={withSuffix(result.file.name, L.zipSuffix, 'zip')} />}
      <ResultFiles locale={locale} files={files} maxShown={200} />
    </ResultCard>
  );
}
