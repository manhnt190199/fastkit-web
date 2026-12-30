import { useEffect, useRef, useState } from 'preact/hooks';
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
import { formatBytes } from '@/lib/format';
import { runWorker } from '@/lib/worker-client';
import { withExtension } from '@/lib/security/filename';
import { Seg, useStoredOptions } from '@/lib/image/controls';
import { RangeField, useBlobResult } from '@/lib/image-kit/ui';
import {
  MAX_COLORS,
  MAX_SVG_PIXELS,
  MIN_COLORS,
  PRESETS,
  presetForVariant,
  sanitizeOptions,
  traceParams,
  type Preset,
  type SvgOptions,
} from './logic';
import { copyBuffer, prepareImage, type PreparedImage } from './prepare';
import type { SvgTaskInput, SvgTaskOutput } from './worker';

const ACCEPT: FileKind[] = ['png', 'jpeg', 'webp', 'gif', 'bmp', 'avif'];
/** SVG lớn hơn mức này thường nặng khi mở trong trình duyệt / phần mềm thiết kế. */
const HEAVY_SVG_BYTES = 5 * 1024 * 1024;

const T = {
  vi: {
    drop: 'Thả ảnh PNG, JPG, WebP vào đây',
    opening: 'Đang mở ảnh…',
    tip: 'Hợp nhất với logo, biểu tượng, hình vẽ có mảng màu rõ ràng. Ảnh chụp nhiều chi tiết sẽ ra SVG nặng và trông giống tranh vẽ.',
    preset: 'Kiểu ảnh',
    logo: 'Logo, màu phẳng',
    illustration: 'Hình minh hoạ',
    lineart: 'Nét đen trắng',
    presetHint: {
      logo: 'Ít màu, góc sắc — hợp với logo, biểu tượng, chữ.',
      illustration: 'Nhiều màu hơn, ưu tiên đường cong mềm.',
      lineart: 'Chỉ giữ nét tối, nền trong suốt — hợp với chữ ký, bản vẽ tay, hình cắt decal.',
    },
    colors: 'Số màu',
    colorsHint: 'Ít màu → file nhỏ, hình gọn. Nhiều màu → giống ảnh gốc hơn nhưng nặng hơn.',
    threshold: 'Ngưỡng sáng/tối',
    thresholdHint: 'Tăng nếu nét bị mất, giảm nếu nền bị lem thành vết đen.',
    detail: 'Độ chi tiết',
    detailHint: 'Thấp: bỏ chấm nhỏ, nhiễu. Cao: giữ chi tiết nhỏ.',
    smoothing: 'Độ mượt',
    smoothingHint: 'Cao: đường cong mềm, ít điểm, file nhỏ hơn. Thấp: bám sát ảnh gốc.',
    scaled: 'Ảnh lớn ({w0} × {h0} px) được thu nhỏ còn {w} × {h} px để vẽ đường nhanh hơn. SVG vẫn có kích thước hiển thị {w0} × {h0}.',
    convert: 'Chuyển sang SVG',
    again: 'Chuyển lại',
    cancel: 'Dừng',
    other: 'Chọn ảnh khác',
    progress: 'Đang vẽ đường…',
    original: 'Ảnh gốc',
    result: 'SVG',
    empty: 'Bấm “Chuyển sang SVG” để xem kết quả ở đây.',
    origAlt: 'Ảnh gốc {name}',
    svgAlt: 'Kết quả SVG của {name}',
    info: '{size} · {layers} màu · {paths} đường viền',
    heavy: 'File SVG khá nặng. Hãy giảm số màu hoặc độ chi tiết, tăng độ mượt để file nhẹ hơn.',
    nothing: 'Không tìm được vùng nào để vẽ. Hãy đổi kiểu ảnh hoặc chỉnh ngưỡng.',
    download: 'Tải SVG',
    private: 'Ảnh được xử lý ngay trên trình duyệt, không tải lên máy chủ.',
  },
  en: {
    drop: 'Drop a PNG, JPG or WebP image here',
    opening: 'Opening image…',
    tip: 'Works best for logos, icons and drawings with clear areas of colour. Detailed photos produce heavy SVGs that look like paintings.',
    preset: 'Image type',
    logo: 'Logo, flat colours',
    illustration: 'Illustration',
    lineart: 'Black & white line art',
    presetHint: {
      logo: 'Few colours and crisp corners — for logos, icons and lettering.',
      illustration: 'More colours, favours smooth curves.',
      lineart: 'Keeps only dark strokes on a transparent background — for signatures, sketches and vinyl cut shapes.',
    },
    colors: 'Number of colours',
    colorsHint: 'Fewer colours → smaller, cleaner file. More colours → closer to the original but heavier.',
    threshold: 'Light/dark threshold',
    thresholdHint: 'Raise it if strokes disappear, lower it if the background turns into dark blotches.',
    detail: 'Detail',
    detailHint: 'Low: drops specks and noise. High: keeps small details.',
    smoothing: 'Smoothing',
    smoothingHint: 'High: softer curves, fewer points, smaller file. Low: follows the original closely.',
    scaled: 'The large image ({w0} × {h0} px) was reduced to {w} × {h} px for faster tracing. The SVG still displays at {w0} × {h0}.',
    convert: 'Convert to SVG',
    again: 'Convert again',
    cancel: 'Stop',
    other: 'Choose another image',
    progress: 'Tracing…',
    original: 'Original',
    result: 'SVG',
    empty: 'Click “Convert to SVG” to see the result here.',
    origAlt: 'Original image {name}',
    svgAlt: 'SVG result for {name}',
    info: '{size} · {layers} colours · {paths} outlines',
    heavy: 'This SVG is quite heavy. Use fewer colours or less detail, or more smoothing, for a lighter file.',
    nothing: 'Nothing to trace was found. Try another image type or adjust the threshold.',
    download: 'Download SVG',
    private: 'The image is processed in your browser and never uploaded.',
  },
} as const;

interface Source {
  cf: CheckedFile;
  url: string;
  img: PreparedImage;
}

export default function Tool({ toolId, locale, variant }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const [stored, setStored] = useStoredOptions('image-to-svg:opts', sanitizeOptions);
  // Trang biến thể (PNG → SVG, JPG → SVG) gợi ý sẵn kiểu ảnh; chỉ lưu lại khi người dùng tự chỉnh.
  const [override, setOverride] = useState<SvgOptions | null>(() => {
    const p = presetForVariant(variant);
    return p && p !== stored.preset ? { ...stored, preset: p, ...PRESETS[p] } : null;
  });
  const opts = override ?? stored;
  const [src, setSrc] = useState<Source | null>(null);
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<{ layers: number; paths: number } | null>(null);
  const { result, set: setResult, clear } = useBlobResult();
  const abort = useRef<AbortController | null>(null);

  useEffect(() => () => src && URL.revokeObjectURL(src.url), [src]);
  useEffect(() => () => abort.current?.abort(), []);

  const set = (p: Partial<SvgOptions>) => {
    setOverride(null);
    setStored({ ...opts, ...p });
    clear();
    setStats(null);
  };

  const open = async (files: CheckedFile[]) => {
    const cf = files[0];
    if (!cf) return;
    setOpening(true);
    setError(null);
    clear();
    setStats(null);
    try {
      const img = await prepareImage(cf, MAX_SVG_PIXELS);
      setSrc({ cf, url: URL.createObjectURL(cf.file), img });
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
    clear();
    setStats(null);
    const input: SvgTaskInput = {
      buf: copyBuffer(img.pixels),
      w: img.w,
      h: img.h,
      outW: img.origW,
      outH: img.origH,
      mode: opts.preset === 'lineart' ? 'bw' : 'color',
      colors: opts.colors,
      threshold: opts.threshold,
      params: traceParams(opts),
    };
    try {
      const r = await runWorker<SvgTaskOutput>(
        () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
        input,
        [input.buf],
        { onProgress: setProgress, signal: ctrl.signal },
      );
      if (!r.paths) {
        setError(L.nothing);
        return;
      }
      setResult({
        blob: new Blob([r.svg], { type: 'image/svg+xml' }),
        name: withExtension(name, 'svg'),
        w: img.origW,
        h: img.origH,
      });
      setStats({ layers: r.layers, paths: r.paths });
    } catch (e) {
      if ((e as { code?: string }).code !== 'aborted') setError(describeError(e, ui, name));
    } finally {
      if (abort.current === ctrl) abort.current = null;
      setBusy(false);
    }
  };

  const reset = () => {
    abort.current?.abort();
    clear();
    setStats(null);
    setError(null);
    setSrc(null);
  };

  const bw = opts.preset === 'lineart';

  return (
    <div class="space-y-6">
      <div class="grid gap-4 md:grid-cols-2">
        <figure class="card flex flex-col items-center gap-2 p-4">
          <figcaption class="label self-start">{L.original}</figcaption>
          <img
            src={src.url}
            alt={fmt(L.origAlt, { name })}
            width={img.origW}
            height={img.origH}
            class="checker h-auto max-h-80 w-auto max-w-full rounded-lg object-contain"
          />
          <p class="text-muted text-sm">
            {img.origW} × {img.origH} px · {formatBytes(cf.file.size, locale)}
          </p>
        </figure>
        <figure class="card flex flex-col items-center gap-2 p-4" aria-live="polite">
          <figcaption class="label self-start">{L.result}</figcaption>
          {result ? (
            <>
              <img
                src={result.url}
                alt={fmt(L.svgAlt, { name })}
                width={result.w}
                height={result.h}
                class="checker h-auto max-h-80 w-auto max-w-full rounded-lg object-contain"
              />
              {stats && (
                <p class="text-muted text-sm">
                  {fmt(L.info, {
                    size: formatBytes(result.blob.size, locale),
                    layers: stats.layers,
                    paths: stats.paths,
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
        <Seg<Preset>
          label={L.preset}
          value={opts.preset}
          options={[
            { value: 'logo', label: L.logo },
            { value: 'illustration', label: L.illustration },
            { value: 'lineart', label: L.lineart },
          ]}
          onChange={(preset) => set({ preset, ...PRESETS[preset] })}
          hint={L.presetHint[opts.preset]}
          disabled={busy}
        />
        <div class="grid gap-5 sm:grid-cols-3">
          {bw ? (
            <RangeField
              label={L.threshold}
              value={opts.threshold}
              min={1}
              max={254}
              onChange={(threshold) => set({ threshold })}
              hint={L.thresholdHint}
              disabled={busy}
            />
          ) : (
            <RangeField
              label={L.colors}
              value={opts.colors}
              min={MIN_COLORS}
              max={MAX_COLORS}
              onChange={(colors) => set({ colors })}
              hint={L.colorsHint}
              disabled={busy}
            />
          )}
          <RangeField
            label={L.detail}
            value={opts.detail}
            min={1}
            max={5}
            display={(v) => `${v}/5`}
            onChange={(detail) => set({ detail })}
            hint={L.detailHint}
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
        {img.scaled && (
          <p class="alert-info">
            <Icon name="info" class="mt-0.5 shrink-0" />
            <span>{fmt(L.scaled, { w0: img.origW, h0: img.origH, w: img.w, h: img.h })}</span>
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
            {result ? L.again : L.convert}
          </button>
        )}
        {result && <DownloadButton blob={result.blob} filename={result.name} locale={locale} label={L.download} />}
        <button type="button" class="btn-secondary" onClick={reset}>
          {L.other}
        </button>
      </div>
      {busy && <ProgressBar value={progress} label={L.progress} />}
      {result && result.blob.size > HEAVY_SVG_BYTES && <p class="alert-warning">{L.heavy}</p>}
      <ErrorMessage messages={error} />
      <p class="hint">{L.private}</p>
    </div>
  );
}
