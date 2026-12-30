import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { FileKind } from '@/tools/registry';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t } from '@/i18n';
import { runWorker } from '@/lib/worker-client';
import { EXT_FOR } from '@/lib/image/decode';
import { QualityField, Seg, useStoredOptions, useWebpSupport } from '@/lib/image/controls';
import { withSuffix } from '@/lib/security/filename';
import { ctx2d, downscale, makeCanvas, release, resolveType, toBlob, type OutFmt } from '@/lib/image-kit/canvas';
import { ImagePicker, OtherImageButton, RangeField, ResultCard, useBlobResult, useSingleImage } from '@/lib/image-kit/ui';
import { applyFilters, isNeutral, NEUTRAL, presetParams, PRESETS, RANGES, type FilterKey, type FilterParams } from './logic';

const ACCEPT: FileKind[] = ['jpeg', 'png', 'webp', 'gif', 'bmp', 'avif'];

const T = {
  vi: {
    presets: 'Bộ lọc có sẵn',
    adjust: 'Tinh chỉnh',
    labels: {
      brightness: 'Độ sáng',
      contrast: 'Tương phản',
      saturation: 'Độ bão hoà màu',
      hue: 'Sắc độ (xoay màu)',
      grayscale: 'Trắng đen',
      sepia: 'Nâu cổ điển (sepia)',
      invert: 'Âm bản',
      blur: 'Làm mờ',
      sharpen: 'Làm nét',
      vignette: 'Tối viền (vignette)',
    } as Record<FilterKey, string>,
    resetAll: 'Đặt lại tất cả',
    compare: 'Giữ để xem ảnh gốc',
    preview: 'Xem trước ảnh đã chỉnh',
    format: 'Định dạng đầu ra',
    keep: 'Giữ nguyên',
    export: 'Lưu ảnh đã chỉnh',
    exporting: 'Đang xử lý ảnh kích thước đầy đủ…',
    suffix: '-chinh-mau',
    previewNote: 'Bản xem trước được thu nhỏ để chạy mượt; ảnh tải về giữ nguyên kích thước gốc.',
  },
  en: {
    presets: 'Presets',
    adjust: 'Adjustments',
    labels: {
      brightness: 'Brightness',
      contrast: 'Contrast',
      saturation: 'Saturation',
      hue: 'Hue rotate',
      grayscale: 'Grayscale',
      sepia: 'Sepia',
      invert: 'Invert',
      blur: 'Blur',
      sharpen: 'Sharpen',
      vignette: 'Vignette',
    } as Record<FilterKey, string>,
    resetAll: 'Reset all',
    compare: 'Hold to see original',
    preview: 'Preview of the edited image',
    format: 'Output format',
    keep: 'Same as input',
    export: 'Save edited image',
    exporting: 'Processing the full-size image…',
    suffix: '-edited',
    previewNote: 'The preview is scaled down to stay smooth; the download keeps the original size.',
  },
} as const;

const ORDER: FilterKey[] = [
  'brightness',
  'contrast',
  'saturation',
  'hue',
  'grayscale',
  'sepia',
  'invert',
  'blur',
  'sharpen',
  'vignette',
];

interface OutOpts {
  format: OutFmt;
  quality: number;
}
const sanitizeOut = (v: unknown): OutOpts => {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<OutOpts>;
  const q = Number(o.quality);
  return {
    format: (['keep', 'png', 'jpeg', 'webp'] as const).includes(o.format as OutFmt) ? (o.format as OutFmt) : 'keep',
    quality: Number.isFinite(q) && q >= 0.1 && q <= 1 ? q : 0.92,
  };
};

async function exportOnMain(bmp: ImageBitmap, p: FilterParams, type: 'image/jpeg' | 'image/png' | 'image/webp', q: number) {
  const c = makeCanvas(bmp.width, bmp.height);
  try {
    const ctx = ctx2d(c, { willReadFrequently: true });
    if (type === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, c.width, c.height);
    }
    ctx.drawImage(bmp, 0, 0);
    const img = ctx.getImageData(0, 0, c.width, c.height);
    applyFilters(img.data, c.width, c.height, p);
    ctx.putImageData(img, 0, 0);
    return await toBlob(c, type, q);
  } finally {
    release(c);
  }
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const webpOk = useWebpSupport() !== false;
  const img = useSingleImage(locale);
  const { result, set: setResult, clear } = useBlobResult();
  const [out, setOut] = useStoredOptions('image-filters:out', sanitizeOut);
  const [params, setParams] = useState<FilterParams>(NEUTRAL);
  const [presetId, setPresetId] = useState('none');
  const [showOrig, setShowOrig] = useState(false);
  const [small, setSmall] = useState<ImageBitmap | null>(null);
  const base = useRef<ImageData | null>(null);
  const view = useRef<HTMLCanvasElement>(null);

  // Ảnh xem trước thu nhỏ + dữ liệu điểm ảnh gốc của nó
  useEffect(() => {
    let alive = true;
    let made: ImageBitmap | null = null;
    base.current = null;
    setSmall(null);
    if (!img.bmp) return;
    downscale(img.bmp, 900).then((b) => {
      made = b;
      if (!alive) return b.close();
      const c = makeCanvas(b.width, b.height);
      const ctx = ctx2d(c, { willReadFrequently: true });
      ctx.drawImage(b, 0, 0);
      base.current = ctx.getImageData(0, 0, b.width, b.height);
      release(c);
      setSmall(b);
    });
    return () => {
      alive = false;
      made?.close();
    };
  }, [img.bmp]);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const c = view.current;
      const b = base.current;
      if (!c || !b) return;
      c.width = b.width;
      c.height = b.height;
      const data = new ImageData(new Uint8ClampedArray(b.data), b.width, b.height);
      if (!showOrig) applyFilters(data.data, b.width, b.height, params);
      c.getContext('2d')?.putImageData(data, 0, 0);
    });
    return () => cancelAnimationFrame(id);
  }, [small, params, showOrig]);

  const change = (k: FilterKey, v: number) => {
    setParams((p) => ({ ...p, [k]: v }));
    setPresetId('');
    clear();
  };

  const save = async () => {
    const bmp = img.bmp;
    const f = img.file;
    if (!bmp || !f) return;
    img.setBusy(true);
    img.setError(null);
    clear();
    const type = resolveType(out.format, f.kind, webpOk);
    const q = out.quality;
    try {
      let blob: Blob;
      try {
        const copy = await createImageBitmap(bmp);
        const r = await runWorker<{ blob: Blob }>(
          () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
          { bitmap: copy, params, type, quality: type === 'image/png' ? undefined : q },
          [copy],
        );
        blob = r.blob;
      } catch (e) {
        if ((e as { code?: string }).code !== 'unsupported') throw e;
        blob = await exportOnMain(bmp, params, type, q);
      }
      setResult({
        blob,
        name: withSuffix(f.file.name || 'image', L.suffix, EXT_FOR[type]),
        w: bmp.width,
        h: bmp.height,
      });
    } catch (e) {
      img.setError(describeError(e, ui, f.file.name));
    } finally {
      img.setBusy(false);
    }
  };

  if (!img.bmp) {
    return (
      <ImagePicker
        locale={locale}
        toolId={toolId}
        accept={ACCEPT}
        busy={img.busy}
        error={img.error}
        onFiles={(f) => {
          setParams(NEUTRAL);
          setPresetId('none');
          clear();
          void img.open(f);
        }}
      />
    );
  }

  const hold = {
    onPointerDown: () => setShowOrig(true),
    onPointerUp: () => setShowOrig(false),
    onPointerLeave: () => setShowOrig(false),
    onPointerCancel: () => setShowOrig(false),
    onKeyDown: (e: KeyboardEvent) => (e.key === ' ' || e.key === 'Enter') && setShowOrig(true),
    onKeyUp: () => setShowOrig(false),
  };

  return (
    <div class="space-y-6">
      <div class="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div class="card space-y-3 p-3 sm:p-4 lg:sticky lg:top-4 lg:self-start">
          <canvas
            ref={view}
            role="img"
            aria-label={L.preview}
            class="checker mx-auto block h-auto max-h-[60vh] w-auto max-w-full rounded-lg"
          />
          <div class="flex flex-wrap items-center justify-between gap-2">
            <button type="button" class="btn-secondary btn-sm select-none" aria-pressed={showOrig} {...hold}>
              <Icon name="eye" size={16} />
              {L.compare}
            </button>
            <p class="hint">{L.previewNote}</p>
          </div>
        </div>
        <div class="card space-y-5 p-4 sm:p-5">
          <div>
            <p class="label">{L.presets}</p>
            <div class="flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  class={presetId === p.id ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'}
                  aria-pressed={presetId === p.id}
                  onClick={() => {
                    setParams(presetParams(p.id));
                    setPresetId(p.id);
                    clear();
                  }}
                >
                  {p.name[locale]}
                </button>
              ))}
            </div>
          </div>
          <fieldset class="space-y-1">
            <legend class="label">{L.adjust}</legend>
            {ORDER.map((k) => (
              <RangeField
                key={k}
                label={L.labels[k]}
                value={params[k]}
                min={RANGES[k][0]}
                max={RANGES[k][1]}
                unit={k === 'hue' ? '°' : k === 'blur' ? '' : ''}
                display={(v) => (k === 'hue' ? `${v}°` : v > 0 && RANGES[k][0] < 0 ? `+${v}` : String(v))}
                onChange={(v) => change(k, v)}
              />
            ))}
          </fieldset>
          <button
            type="button"
            class="btn-ghost btn-sm"
            disabled={isNeutral(params)}
            onClick={() => {
              setParams(NEUTRAL);
              setPresetId('none');
              clear();
            }}
          >
            <Icon name="refresh" size={16} />
            {L.resetAll}
          </button>
        </div>
      </div>

      <div class="card space-y-5 p-4 sm:p-5">
        <Seg<OutFmt>
          label={L.format}
          value={out.format}
          options={[
            { value: 'keep', label: L.keep },
            { value: 'jpeg', label: 'JPG' },
            { value: 'png', label: 'PNG' },
            { value: 'webp', label: 'WebP', disabled: !webpOk },
          ]}
          onChange={(format) => setOut({ format })}
        />
        {out.format !== 'png' && (
          <QualityField locale={locale} value={out.quality} onChange={(quality) => setOut({ quality })} />
        )}
      </div>

      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn-primary" onClick={save} disabled={img.busy}>
          <Icon name="download" />
          {img.busy ? L.exporting : L.export}
        </button>
        <OtherImageButton locale={locale} onClick={() => (clear(), img.reset())} disabled={img.busy} />
      </div>
      <ErrorMessage messages={img.error} />
      <ResultCard locale={locale} result={result} onReset={() => (clear(), img.reset())} />
    </div>
  );
}
