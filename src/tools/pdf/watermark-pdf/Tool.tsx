/**
 * Chèn watermark PDF: chữ (tiếng Việt, font Nunito nhúng) hoặc ảnh; ở giữa, chéo trang hoặc lát kín trang;
 * độ mờ, cỡ, màu, góc xoay; áp dụng cho tất cả hoặc một số trang. Xem trước ngay trên ảnh trang (CSS),
 * xử lý thật bằng pdf-lib trong Web Worker.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { Dropzone } from '@/ui/Dropzone';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { Icon } from '@/ui/Icon';
import { withSuffix } from '@/lib/security/filename';
import { formatBytes } from '@/lib/format';
import { fmt } from '@/i18n';
import { pdfBlob } from '@/lib/pdf/client';
import { PDF_T } from '@/lib/pdf/strings';
import { usePdfFile } from '@/lib/pdf/usePdfFile';
import { FileBar } from '@/lib/pdf/FileBar';
import { ResultCard } from '@/lib/pdf/ResultCard';
import { runKitTask } from '@/lib/pdf-kit/client';
import { loadFonts } from '@/lib/pdf-kit/fonts';
import { imageFileToPng, type PngImage } from '@/lib/pdf-kit/image';
import { KIT_T } from '@/lib/pdf-kit/strings';
import { PageRangeField, usePageRange } from '@/lib/pdf-kit/PageRangeField';
import { usePageImage } from '@/lib/pdf-kit/PagePlacer';
import { useStoredOpts, pick, num, bool, hex } from '@/lib/pdf-kit/useStoredOpts';
import { ColorField, NumberField, PdfDrop, RangeField, Seg, useJob } from '@/lib/pdf-kit/ui';
import type { WatermarkOpts } from '@/lib/pdf-kit/tasks';
import { diagonalAngle, tileCenters } from './logic';

const T = {
  vi: {
    dropTitle: 'Kéo thả file PDF cần chèn watermark vào đây',
    kind: 'Loại watermark',
    kinds: { text: 'Chữ', image: 'Ảnh / logo' },
    text: 'Nội dung chữ',
    textPh: 'VD: BẢN SAO, MẬT, Tên công ty…',
    defaultText: 'BẢN SAO',
    image: 'Ảnh watermark',
    imageDrop: 'Chọn ảnh PNG/JPG (logo nền trong suốt đẹp nhất)',
    imageChange: 'Đổi ảnh khác',
    imageScale: 'Chiều rộng ảnh',
    layout: 'Vị trí',
    layouts: { center: 'Giữa trang', diagonal: 'Chéo trang', tiled: 'Lát kín trang' },
    opacity: 'Độ đậm',
    rotation: 'Góc xoay',
    previewHint: 'Ảnh xem trước gần đúng; vị trí và cỡ chữ thật được tính lại khi lưu.',
    previewOf: 'Xem trước trang {n}',
    needText: 'Hãy nhập nội dung watermark.',
    needImage: 'Hãy chọn ảnh watermark.',
    needPages: 'Hãy chọn ít nhất một trang.',
    run: 'Chèn watermark',
    running: 'Đang chèn watermark…',
    summary: 'Đã chèn watermark vào {count}/{pages} trang · {size}',
    suffix: '-watermark',
  },
  en: {
    dropTitle: 'Drop the PDF to watermark here',
    kind: 'Watermark type',
    kinds: { text: 'Text', image: 'Image / logo' },
    text: 'Text',
    textPh: 'e.g. COPY, CONFIDENTIAL, company name…',
    defaultText: 'CONFIDENTIAL',
    image: 'Watermark image',
    imageDrop: 'Choose a PNG/JPG (a transparent logo works best)',
    imageChange: 'Choose another image',
    imageScale: 'Image width',
    layout: 'Position',
    layouts: { center: 'Center', diagonal: 'Diagonal', tiled: 'Tiled' },
    opacity: 'Opacity',
    rotation: 'Rotation',
    previewHint: 'Approximate preview; exact size and position are calculated when saving.',
    previewOf: 'Preview of page {n}',
    needText: 'Enter the watermark text.',
    needImage: 'Choose a watermark image.',
    needPages: 'Select at least one page.',
    run: 'Add watermark',
    running: 'Adding watermark…',
    summary: 'Watermark added to {count} of {pages} pages · {size}',
    suffix: '-watermark',
  },
} as const;

type Opts = WatermarkOpts;
const KEY = 'watermark-pdf:opts';

function sanitize(locale: 'vi' | 'en') {
  return (v: Partial<Opts>): Opts => ({
    kind: pick(v.kind, ['text', 'image'] as const, 'text'),
    text: typeof v.text === 'string' && v.text.trim() ? v.text.slice(0, 200) : T[locale].defaultText,
    fontSize: num(v.fontSize, 6, 200, 60),
    bold: bool(v.bold, true),
    color: hex(v.color, '#dc2626'),
    imageScale: num(v.imageScale, 0.05, 1, 0.4),
    layout: pick(v.layout, ['center', 'diagonal', 'tiled'] as const, 'diagonal'),
    opacity: num(v.opacity, 0.05, 1, 0.25),
    rotation: num(v.rotation, -90, 90, 0),
  });
}

/** Xem trước bằng CSS trên ảnh trang (không cần chạy pdf-lib). */
function Preview({ url, w, h, o, image, label }: { url: string; w: number; h: number; o: Opts; image: PngImage | null; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [px, setPx] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setPx(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const k = px / w;
  const isText = o.kind === 'text';
  const text = o.text.trim();
  const tw = isText ? text.length * o.fontSize * (o.bold ? 0.62 : 0.56) : w * o.imageScale;
  const th = isText ? o.fontSize * 0.7 : image ? (tw * image.height) / image.width : 0;
  const angle = o.layout === 'diagonal' ? diagonalAngle(w, h) : o.rotation;
  const centers = o.layout === 'tiled' ? tileCenters(w, h, tw, th, angle, 80) : [{ x: w / 2, y: h / 2 }];
  const show = isText ? !!text : !!image;
  return (
    <div ref={box} class="relative mx-auto w-full max-w-md overflow-hidden shadow-md">
      <img src={url} alt={label} class="block w-full bg-white" />
      {show &&
        k > 0 &&
        centers.map((c, i) => (
          <div
            key={i}
            aria-hidden="true"
            class="pointer-events-none absolute whitespace-nowrap"
            style={{
              left: `${(c.x / w) * 100}%`,
              top: `${(1 - c.y / h) * 100}%`,
              transform: `translate(-50%, -50%) rotate(${-angle}deg)`,
              opacity: o.opacity,
              color: o.color,
              fontSize: `${o.fontSize * k}px`,
              fontWeight: o.bold ? 700 : 400,
              lineHeight: 1,
            }}
          >
            {isText ? text : <img src={image!.url} alt="" style={{ width: `${tw * k}px`, maxWidth: 'none' }} />}
          </div>
        ))}
    </div>
  );
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const K = KIT_T[locale];
  const P = PDF_T[locale];
  const { pdf, loading, error: openError, open, clear } = usePdfFile(locale);
  const [o, set] = useStoredOpts<Opts>(KEY, sanitize(locale));
  const range = usePageRange(pdf?.pages ?? 0, locale);
  const [image, setImage] = useState<PngImage | null>(null);
  const [imgError, setImgError] = useState<string | null>(null);
  const job = useJob(locale);
  const [result, setResult] = useState<{ blob: Blob; name: string; count: number } | null>(null);
  const previewPage = range.indices?.[0] ?? 0;
  const pageImg = usePageImage(pdf?.doc ?? null, previewPage, 480);

  useEffect(() => () => image && URL.revokeObjectURL(image.url), [image]);

  const reset = () => {
    clear();
    setResult(null);
    job.setError(null);
  };

  const pickImage = async (files: { file: File }[]) => {
    const f = files[0];
    if (!f) return;
    setImgError(null);
    try {
      setImage(await imageFileToPng(f.file, { maxSide: 2000 }));
    } catch {
      setImgError(K.errors.badImage);
    }
  };

  const problem =
    o.kind === 'text' && !o.text.trim()
      ? L.needText
      : o.kind === 'image' && !image
        ? L.needImage
        : !range.indices?.length
          ? L.needPages
          : null;

  const run = async () => {
    if (!pdf || problem || !range.indices) return;
    const pages = range.indices;
    const res = await job.run(async (onProgress) => {
      const { fonts, transfer } =
        o.kind === 'text' ? await loadFonts(o.bold ? { bold: true } : { regular: true }) : { fonts: {}, transfer: [] };
      const buf = pdf.buffer.slice(0);
      const img = o.kind === 'image' && image ? image.bytes.slice(0) : undefined;
      return runKitTask({ op: 'watermark', file: buf, pages, opts: o, fonts, image: img }, [buf, ...transfer, ...(img ? [img] : [])], {
        onProgress,
      });
    }, pdf.file.name);
    if (res) setResult({ blob: pdfBlob(res.pdfs[0]!), name: withSuffix(pdf.file.name, L.suffix, 'pdf'), count: res.touched ?? pages.length });
  };

  if (result && pdf) {
    return (
      <ResultCard
        locale={locale}
        blob={result.blob}
        filename={result.name}
        summary={fmt(L.summary, { count: result.count, pages: pdf.pages, size: formatBytes(result.blob.size, locale) })}
        onReset={reset}
      />
    );
  }

  if (!pdf) return <PdfDrop locale={locale} toolId={toolId} title={L.dropTitle} loading={loading} error={openError} onFiles={open} />;

  return (
    <div class="space-y-5">
      <FileBar locale={locale} file={pdf.file} pages={pdf.pages} onChange={reset} disabled={job.busy} />
      <div class="grid gap-6 lg:grid-cols-[1fr_minmax(0,22rem)]">
        <div class="space-y-5">
          <Seg
            label={L.kind}
            value={o.kind}
            options={[
              { value: 'text', label: L.kinds.text },
              { value: 'image', label: L.kinds.image },
            ]}
            onChange={(kind) => set({ kind })}
          />
          {o.kind === 'text' ? (
            <div class="space-y-4">
              <div>
                <label class="label" for="wm-text">
                  {L.text}
                </label>
                <input
                  id="wm-text"
                  class="field"
                  type="text"
                  maxLength={200}
                  placeholder={L.textPh}
                  value={o.text}
                  onInput={(e) => set({ text: e.currentTarget.value })}
                />
              </div>
              <div class="grid grid-cols-2 gap-4">
                <NumberField id="wm-size" label={K.fontSize} value={o.fontSize} min={6} max={200} onChange={(fontSize) => set({ fontSize })} />
                <ColorField id="wm-color" label={K.color} value={o.color} onChange={(color) => set({ color })} />
              </div>
              <label class="check">
                <input type="checkbox" checked={o.bold} onChange={(e) => set({ bold: e.currentTarget.checked })} />
                <span>{K.bold}</span>
              </label>
            </div>
          ) : (
            <div class="space-y-3">
              <p class="label">{L.image}</p>
              {image && (
                <div class="card bg-surface-2 flex items-center gap-3 p-3">
                  <img src={image.url} alt={L.image} class="h-16 w-auto max-w-[8rem] object-contain" />
                  <span class="text-muted text-sm">
                    {image.width}×{image.height}px
                  </span>
                </div>
              )}
              <Dropzone
                locale={locale}
                accept={['png', 'jpeg', 'webp']}
                toolId={toolId}
                onFiles={pickImage}
                compact
                title={image ? L.imageChange : L.imageDrop}
              />
              <ErrorMessage messages={imgError} />
              <RangeField
                id="wm-scale"
                label={L.imageScale}
                value={Math.round(o.imageScale * 100)}
                min={5}
                max={100}
                display={`${Math.round(o.imageScale * 100)}%`}
                onChange={(v) => set({ imageScale: v / 100 })}
              />
            </div>
          )}

          <Seg
            label={L.layout}
            value={o.layout}
            options={(['center', 'diagonal', 'tiled'] as const).map((v) => ({ value: v, label: L.layouts[v] }))}
            onChange={(layout) => set({ layout })}
          />
          <div class="grid gap-4 sm:grid-cols-2">
            <RangeField
              id="wm-opacity"
              label={L.opacity}
              value={Math.round(o.opacity * 100)}
              min={5}
              max={100}
              display={`${Math.round(o.opacity * 100)}%`}
              onChange={(v) => set({ opacity: v / 100 })}
            />
            {o.layout !== 'diagonal' && (
              <RangeField
                id="wm-rot"
                label={L.rotation}
                value={o.rotation}
                min={-90}
                max={90}
                step={5}
                display={`${o.rotation}°`}
                onChange={(rotation) => set({ rotation })}
              />
            )}
          </div>
          <PageRangeField id="wm-range" locale={locale} state={range} total={pdf.pages} disabled={job.busy} />
        </div>

        <div class="space-y-2">
          <p class="label">{fmt(L.previewOf, { n: previewPage + 1 })}</p>
          {pageImg ? (
            <Preview url={pageImg.url} w={pageImg.w} h={pageImg.h} o={o} image={image} label={fmt(P.page, { n: previewPage + 1 })} />
          ) : (
            <div class="bg-surface-2 text-muted flex aspect-[3/4] items-center justify-center rounded-lg text-sm">{K.loadingPage}</div>
          )}
          <p class="hint">{L.previewHint}</p>
        </div>
      </div>

      <div class="space-y-3">
        {problem && <p class="hint">{problem}</p>}
        <button type="button" class="btn-primary w-full sm:w-auto" disabled={job.busy || !!problem} onClick={run}>
          <Icon name="pd-watermark" />
          {job.busy ? L.running : L.run}
        </button>
        {job.busy && <ProgressBar value={job.progress} label={L.running} />}
        <ErrorMessage messages={job.error} />
        <p class="hint">{P.privacy}</p>
      </div>
    </div>
  );
}
