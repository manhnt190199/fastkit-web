import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Segment } from 'imagetracerjs';
import type { ToolProps } from '@/ui/types';
import type { FileKind } from '@/tools/registry';
import type { CheckedFile } from '@/lib/security/validate-files';
import { Dropzone } from '@/ui/Dropzone';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { DownloadButton } from '@/ui/DownloadButton';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t, fmt } from '@/i18n';
import { formatBytes, formatNumber } from '@/lib/format';
import { runWorker } from '@/lib/worker-client';
import { withExtension } from '@/lib/security/filename';
import { Seg, useStoredOptions } from '@/lib/image/controls';
import { CheckField, NumberField, PreviewCanvas, RangeField, usePreviewBitmap } from '@/lib/image-kit/ui';
import { ctx2d, makeCanvas } from '@/lib/image-kit/canvas';
import { binarize } from '../image-to-svg/logic';
import { copyBuffer, prepareImage, type PreparedImage } from '../image-to-svg/prepare';
import { DEFAULTS, MAX_DXF_PIXELS, MAX_MM, dxfTraceParams, sanitizeOptions, type DxfOptions } from './logic';
import { flattenPath, writeDxf } from './dxf';
import type { DxfTaskInput, DxfTaskOutput } from './worker';

const ACCEPT: FileKind[] = ['png', 'jpeg', 'webp', 'gif', 'bmp', 'avif'];

const T = {
  vi: {
    drop: 'Thả ảnh JPG, PNG (logo, bản vẽ) vào đây',
    opening: 'Đang mở ảnh…',
    tip: 'Nên dùng ảnh rõ nét, tương phản cao: logo, chữ, bản vẽ đen trắng, hình in. Ảnh chụp nhiều màu cần chỉnh ngưỡng để tách hình khỏi nền.',
    preview: 'Xem nhanh vùng nét',
    previewAlt: 'Ảnh {name} sau khi tách nét theo ngưỡng',
    result: 'Đường viền DXF',
    resultAlt: 'Đường viền sẽ ghi vào file DXF của {name}',
    empty: 'Bấm “Tạo DXF” để vẽ đường viền.',
    threshold: 'Ngưỡng sáng/tối',
    thresholdHint: 'Vùng tối hơn ngưỡng thành nét (màu đen ở khung xem nhanh).',
    invert: 'Đảo màu (hình sáng trên nền tối)',
    despeckle: 'Lọc chấm nhỏ',
    despeckleHint: 'Cao hơn: bỏ nhiều đốm bụi, nhiễu; quá cao có thể mất chi tiết nhỏ.',
    smoothing: 'Độ mượt',
    smoothingHint: 'Cao hơn: đường cong mềm, ít điểm hơn — máy cắt chạy êm hơn.',
    sizeBy: 'Đặt kích thước theo',
    width: 'Chiều rộng',
    height: 'Chiều cao',
    mm: 'Kích thước (mm)',
    sizeHint: 'Tính theo phần hình đã vẽ, không gồm khoảng trắng quanh hình. Đơn vị trong file: milimét.',
    scaled: 'Ảnh lớn được thu nhỏ còn {w} × {h} px để vẽ đường. Kích thước bản vẽ vẫn theo số mm bạn chọn.',
    trace: 'Tạo DXF',
    again: 'Vẽ lại',
    cancel: 'Dừng',
    other: 'Chọn ảnh khác',
    progress: 'Đang vẽ đường viền…',
    info: '{count} đường viền khép kín · {w} × {h} mm · {size}',
    nothing: 'Không tìm thấy nét nào. Hãy chỉnh ngưỡng, bật/tắt “Đảo màu” hoặc giảm lọc chấm nhỏ.',
    download: 'Tải DXF',
    private: 'Ảnh được xử lý ngay trên trình duyệt, không tải lên máy chủ.',
  },
  en: {
    drop: 'Drop a JPG or PNG (logo, drawing) here',
    opening: 'Opening image…',
    tip: 'Use sharp, high-contrast images: logos, lettering, black-and-white drawings, prints. Colourful photos need the threshold adjusted to separate the shape from the background.',
    preview: 'Quick threshold preview',
    previewAlt: 'Image {name} split into strokes by the threshold',
    result: 'DXF outlines',
    resultAlt: 'Outlines that will be written to the DXF file for {name}',
    empty: 'Click “Create DXF” to trace the outlines.',
    threshold: 'Light/dark threshold',
    thresholdHint: 'Areas darker than the threshold become shapes (black in the quick preview).',
    invert: 'Invert (light shape on a dark background)',
    despeckle: 'Remove specks',
    despeckleHint: 'Higher: drops more dust and noise; too high may remove small details.',
    smoothing: 'Smoothing',
    smoothingHint: 'Higher: softer curves and fewer points — smoother machine motion.',
    sizeBy: 'Set size by',
    width: 'Width',
    height: 'Height',
    mm: 'Size (mm)',
    sizeHint: 'Measured on the traced shape, excluding empty space around it. File units: millimetres.',
    scaled: 'The large image was reduced to {w} × {h} px for tracing. The drawing size still follows the millimetres you choose.',
    trace: 'Create DXF',
    again: 'Trace again',
    cancel: 'Stop',
    other: 'Choose another image',
    progress: 'Tracing outlines…',
    info: '{count} closed outlines · {w} × {h} mm · {size}',
    nothing: 'No shapes found. Adjust the threshold, toggle “Invert” or lower speck removal.',
    download: 'Download DXF',
    private: 'The image is processed in your browser and never uploaded.',
  },
} as const;

interface Source {
  cf: CheckedFile;
  img: PreparedImage;
}

interface Traced {
  paths: Segment[][];
  svgUrl: string;
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const [opts, setStored] = useStoredOptions('image-to-dxf:opts', sanitizeOptions);
  const [src, setSrc] = useState<Source | null>(null);
  const [traced, setTracedState] = useState<Traced | null>(null);
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const urlRef = useRef<string | null>(null);
  const small = usePreviewBitmap(src?.cf, 640);

  const setTraced = (v: Traced | null) => {
    if (urlRef.current && urlRef.current !== v?.svgUrl) URL.revokeObjectURL(urlRef.current);
    urlRef.current = v?.svgUrl ?? null;
    setTracedState(v);
  };
  useEffect(
    () => () => {
      abort.current?.abort();
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    [],
  );

  /** Đổi tuỳ chọn vẽ đường → kết quả cũ không còn đúng; đổi kích thước mm thì chỉ cần ghi lại DXF. */
  const set = (p: Partial<DxfOptions>, retrace = true) => {
    setStored(p);
    if (retrace) setTraced(null);
  };

  const polys = useMemo(() => (traced ? traced.paths.map((p) => flattenPath(p, 0.02)) : []), [traced]);
  const dxf = useMemo(
    () => (polys.length ? writeDxf(polys, { by: opts.sizeBy, mm: opts.sizeMm }) : null),
    [polys, opts.sizeBy, opts.sizeMm],
  );
  const dxfBlob = useMemo(() => (dxf ? new Blob([dxf.text], { type: 'application/dxf' }) : null), [dxf]);

  const open = async (files: CheckedFile[]) => {
    const cf = files[0];
    if (!cf) return;
    setOpening(true);
    setError(null);
    setTraced(null);
    try {
      setSrc({ cf, img: await prepareImage(cf, MAX_DXF_PIXELS) });
    } catch (e) {
      setError(describeError(e, ui, cf.file.name));
    } finally {
      setOpening(false);
    }
  };

  if (!src) {
    return (
      <div class="space-y-3">
        <Dropzone locale={locale} accept={ACCEPT} onFiles={open} toolId={toolId} paste title={L.drop} disabled={opening} />
        {opening && (
          <p class="hint" aria-live="polite">
            {L.opening}
          </p>
        )}
        <p class="alert-info">
          <Icon name="info" class="mt-0.5 shrink-0" />
          <span>{L.tip}</span>
        </p>
        <ErrorMessage messages={error} />
      </div>
    );
  }

  const { img, cf } = src;
  const name = cf.file.name || 'image';

  const run = async () => {
    const ctrl = new AbortController();
    abort.current = ctrl;
    setBusy(true);
    setProgress(0);
    setError(null);
    setTraced(null);
    const input: DxfTaskInput = {
      buf: copyBuffer(img.pixels),
      w: img.w,
      h: img.h,
      outW: img.origW,
      outH: img.origH,
      threshold: opts.threshold,
      invert: opts.invert,
      params: dxfTraceParams(opts),
    };
    try {
      const r = await runWorker<DxfTaskOutput>(
        () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
        input,
        [input.buf],
        { onProgress: setProgress, signal: ctrl.signal },
      );
      if (!r.paths.length) {
        setError(L.nothing);
        return;
      }
      setTraced({ paths: r.paths, svgUrl: URL.createObjectURL(new Blob([r.svg], { type: 'image/svg+xml' })) });
    } catch (e) {
      if ((e as { code?: string }).code !== 'aborted') setError(describeError(e, ui, name));
    } finally {
      if (abort.current === ctrl) abort.current = null;
      setBusy(false);
    }
  };

  const reset = () => {
    abort.current?.abort();
    setTraced(null);
    setError(null);
    setSrc(null);
  };

  const renderPreview = () => {
    if (!small) return null;
    const c = makeCanvas(small.width, small.height);
    const ctx = ctx2d(c, { willReadFrequently: true });
    ctx.drawImage(small, 0, 0);
    const id = ctx.getImageData(0, 0, c.width, c.height);
    binarize(id.data, opts.threshold, opts.invert);
    ctx.putImageData(id, 0, 0);
    return c;
  };

  const mm = (v: number) => formatNumber(v, locale, 1);

  return (
    <div class="space-y-6">
      <div class="grid gap-4 md:grid-cols-2">
        <figure class="card flex flex-col items-center gap-2 p-4">
          <figcaption class="label self-start">{L.preview}</figcaption>
          {small ? (
            <PreviewCanvas
              render={renderPreview}
              deps={[small, opts.threshold, opts.invert]}
              label={fmt(L.previewAlt, { name })}
              maxHeight={320}
              checker={false}
            />
          ) : (
            <p class="text-muted my-auto py-10 text-sm">{L.opening}</p>
          )}
        </figure>
        <figure class="card flex flex-col items-center gap-2 p-4" aria-live="polite">
          <figcaption class="label self-start">{L.result}</figcaption>
          {traced ? (
            <>
              <img
                src={traced.svgUrl}
                alt={fmt(L.resultAlt, { name })}
                width={img.origW}
                height={img.origH}
                class="h-auto max-h-80 w-auto max-w-full rounded-lg object-contain"
              />
              {dxf && dxfBlob && (
                <p class="text-muted text-center text-sm">
                  {fmt(L.info, {
                    count: dxf.count,
                    w: mm(dxf.widthMm),
                    h: mm(dxf.heightMm),
                    size: formatBytes(dxfBlob.size, locale),
                  })}
                </p>
              )}
            </>
          ) : (
            <p class="text-muted my-auto py-10 text-center text-sm">{busy ? L.progress : L.empty}</p>
          )}
        </figure>
      </div>

      <div class="card space-y-5 p-4 sm:p-5">
        <div class="grid gap-5 sm:grid-cols-3">
          <RangeField
            label={L.threshold}
            value={opts.threshold}
            min={1}
            max={254}
            onChange={(threshold) => set({ threshold })}
            hint={L.thresholdHint}
            disabled={busy}
          />
          <RangeField
            label={L.despeckle}
            value={opts.despeckle}
            min={1}
            max={5}
            display={(v) => `${v}/5`}
            onChange={(despeckle) => set({ despeckle })}
            hint={L.despeckleHint}
            disabled={busy}
          />
          <RangeField
            label={L.smoothing}
            value={opts.smoothing}
            min={1}
            max={5}
            display={(v) => `${v}/5`}
            onChange={(smoothing) => set({ smoothing })}
            hint={L.smoothingHint}
            disabled={busy}
          />
        </div>
        <CheckField label={L.invert} checked={opts.invert} onChange={(invert) => set({ invert })} disabled={busy} />
        <div class="grid gap-5 sm:grid-cols-2">
          <Seg<DxfOptions['sizeBy']>
            label={L.sizeBy}
            value={opts.sizeBy}
            options={[
              { value: 'width', label: L.width },
              { value: 'height', label: L.height },
            ]}
            onChange={(sizeBy) => set({ sizeBy }, false)}
          />
          <NumberField
            label={L.mm}
            value={opts.sizeMm}
            min={1}
            max={MAX_MM}
            step={0.1}
            onCommit={(sizeMm) => set({ sizeMm: sizeMm || DEFAULTS.sizeMm }, false)}
            hint={L.sizeHint}
          />
        </div>
        {img.scaled && (
          <p class="alert-info">
            <Icon name="info" class="mt-0.5 shrink-0" />
            <span>{fmt(L.scaled, { w: img.w, h: img.h })}</span>
          </p>
        )}
      </div>

      <div class="flex flex-wrap gap-2">
        {busy ? (
          <button type="button" class="btn-secondary" onClick={() => abort.current?.abort()}>
            <Icon name="x" />
            {L.cancel}
          </button>
        ) : (
          <button type="button" class="btn-primary" onClick={run}>
            <Icon name="convert" />
            {traced ? L.again : L.trace}
          </button>
        )}
        {dxfBlob && <DownloadButton blob={dxfBlob} filename={withExtension(name, 'dxf')} locale={locale} label={L.download} />}
        <button type="button" class="btn-secondary" onClick={reset}>
          {L.other}
        </button>
      </div>
      {busy && <ProgressBar value={progress} label={L.progress} />}
      <ErrorMessage messages={error} />
      <p class="hint">{L.private}</p>
    </div>
  );
}
