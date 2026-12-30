import { useEffect, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { FileKind } from '@/tools/registry';
import type { CheckedFile } from '@/lib/security/validate-files';
import { Dropzone } from '@/ui/Dropzone';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t, fmt } from '@/i18n';
import { EXT_FOR, ImageError, type OutputType } from '@/lib/image/decode';
import { rasterizeSvg } from '@/lib/image/svg';
import { encodeWithFallback } from '@/lib/image/batch';
import { fullSpec } from '@/lib/image/plan';
import { QualityField, Seg, useStoredOptions, useWebpSupport } from '@/lib/image/controls';
import { withSuffix } from '@/lib/security/filename';
import { CheckField, ColorInput, NumberField, ResultCard, useBlobResult } from '@/lib/image-kit/ui';
import { DPIS, outputSize, SCALES, scaleFor, type SizeMode } from './logic';

const ACCEPT: FileKind[] = ['svg'];

const T = {
  vi: {
    drop: 'Thả file SVG vào đây',
    reading: 'Đang mở SVG…',
    natural: 'Kích thước khai báo trong SVG: {w} × {h}',
    noSize: 'SVG không khai báo kích thước — dùng mặc định 1024 px.',
    mode: 'Chọn kích thước theo',
    width: 'Chiều rộng',
    scale: 'Hệ số phóng',
    dpi: 'DPI (in ấn)',
    widthPx: 'Chiều rộng (px)',
    format: 'Định dạng',
    bgOn: 'Tô nền (mặc định giữ trong suốt)',
    bgColor: 'Màu nền',
    jpgBg: 'JPG không có nền trong suốt — dùng màu nền bên dưới.',
    out: 'Ảnh xuất: {w} × {h} px',
    limited: 'Đã giảm để vừa giới hạn của trình duyệt.',
    convert: 'Chuyển đổi',
    other: 'Chọn SVG khác',
    previewAlt: 'Xem trước SVG {name}',
    safe: 'SVG chỉ được hiển thị dưới dạng ảnh (thẻ <img>): mã script hay liên kết bên trong không chạy và không tải gì từ mạng.',
  },
  en: {
    drop: 'Drop an SVG file here',
    reading: 'Opening SVG…',
    natural: 'Size declared in the SVG: {w} × {h}',
    noSize: 'The SVG has no declared size — using a 1024 px default.',
    mode: 'Set size by',
    width: 'Width',
    scale: 'Scale',
    dpi: 'DPI (print)',
    widthPx: 'Width (px)',
    format: 'Format',
    bgOn: 'Fill background (transparent by default)',
    bgColor: 'Background color',
    jpgBg: 'JPG has no transparency — the background color below is used.',
    out: 'Output: {w} × {h} px',
    limited: 'Reduced to fit browser limits.',
    convert: 'Convert',
    other: 'Choose another SVG',
    previewAlt: 'Preview of SVG {name}',
    safe: 'The SVG is only displayed as an image (<img> tag): scripts and links inside it do not run and nothing is loaded from the network.',
  },
} as const;

interface Opts {
  mode: SizeMode;
  width: number;
  scale: number;
  dpi: number;
  format: 'png' | 'jpeg' | 'webp';
  bg: boolean;
  bgColor: string;
  quality: number;
}
const sanitize = (v: unknown): Opts => {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<Opts>;
  const n = (x: unknown, d: number, lo: number, hi: number) => {
    const k = Number(x);
    return Number.isFinite(k) && k >= lo && k <= hi ? k : d;
  };
  return {
    mode: o.mode === 'scale' || o.mode === 'dpi' ? o.mode : 'width',
    width: Math.round(n(o.width, 1024, 1, 16384)),
    scale: n(o.scale, 2, 0.1, 64),
    dpi: n(o.dpi, 300, 10, 2400),
    format: o.format === 'jpeg' || o.format === 'webp' ? o.format : 'png',
    bg: o.bg === true,
    bgColor: typeof o.bgColor === 'string' && /^#[0-9a-f]{6}$/i.test(o.bgColor) ? o.bgColor : '#ffffff',
    quality: n(o.quality, 0.92, 0.1, 1),
  };
};

/** Đọc kích thước SVG qua <img> (không chèn SVG vào trang, script không chạy). */
function naturalSize(url: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.onload = () => resolve({ w: im.naturalWidth, h: im.naturalHeight });
    im.onerror = () => reject(new ImageError('decode'));
    im.src = url;
  });
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const webpOk = useWebpSupport() !== false;
  const [opts, setOpts] = useStoredOptions('svg-to-png:opts', sanitize);
  const [svg, setSvg] = useState<{ cf: CheckedFile; url: string; w: number; h: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { result, set: setResult, clear } = useBlobResult();
  useEffect(() => () => svg && URL.revokeObjectURL(svg.url), [svg]);
  const set = (p: Partial<Opts>) => {
    setOpts(p);
    clear();
  };

  const open = async (files: CheckedFile[]) => {
    const cf = files[0];
    if (!cf) return;
    setBusy(true);
    setError(null);
    clear();
    const url = URL.createObjectURL(cf.file);
    try {
      const { w, h } = await naturalSize(url);
      setSvg({ cf, url, w, h });
    } catch (e) {
      URL.revokeObjectURL(url);
      setError(describeError(e, ui, cf.file.name));
    } finally {
      setBusy(false);
    }
  };

  if (!svg) {
    return (
      <div class="space-y-3">
        <Dropzone locale={locale} accept={ACCEPT} onFiles={open} toolId={toolId} title={L.drop} disabled={busy} />
        {busy && <p class="hint">{L.reading}</p>}
        <ErrorMessage messages={error} />
      </div>
    );
  }

  const value = opts.mode === 'width' ? opts.width : opts.mode === 'dpi' ? opts.dpi : opts.scale;
  const size = outputSize(opts.mode, value, svg.w, svg.h);
  const format = opts.format === 'webp' && !webpOk ? 'png' : opts.format;
  const type: OutputType = format === 'jpeg' ? 'image/jpeg' : format === 'webp' ? 'image/webp' : 'image/png';
  const bg = format === 'jpeg' || opts.bg ? opts.bgColor : undefined;

  const convert = async () => {
    setBusy(true);
    setError(null);
    clear();
    try {
      const scale = scaleFor(opts.mode, value, svg.w);
      let w = 0;
      let h = 0;
      const blob = await encodeWithFallback(
        async () => {
          const b = await rasterizeSvg(svg.cf.file, scale);
          w = b.width;
          h = b.height;
          return b;
        },
        () => fullSpec(w, h, w, h, type, opts.quality, bg),
      );
      setResult({ blob, name: withSuffix(svg.cf.file.name || 'image', '', EXT_FOR[type]), w, h });
    } catch (e) {
      setError(describeError(e, ui, svg.cf.file.name));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div class="space-y-6">
      <div class="grid gap-4 md:grid-cols-2">
        <div class="card flex flex-col items-center gap-2 p-4">
          <img
            src={svg.url}
            alt={fmt(L.previewAlt, { name: svg.cf.file.name })}
            width={svg.w || 256}
            height={svg.h || 256}
            class="checker h-auto max-h-72 w-auto max-w-full rounded-lg object-contain"
          />
          <p class="text-muted text-sm">{svg.w && svg.h ? fmt(L.natural, { w: svg.w, h: svg.h }) : L.noSize}</p>
          <p class="hint text-center">{L.safe}</p>
        </div>
        <div class="card space-y-5 p-4 sm:p-5">
          <Seg<SizeMode>
            label={L.mode}
            value={opts.mode}
            options={[
              { value: 'width', label: L.width },
              { value: 'scale', label: L.scale },
              { value: 'dpi', label: L.dpi },
            ]}
            onChange={(mode) => set({ mode })}
          />
          {opts.mode === 'width' && (
            <NumberField label={L.widthPx} value={opts.width} min={1} max={16384} onCommit={(width) => set({ width })} />
          )}
          {opts.mode === 'scale' && (
            <Seg<number> label={L.scale} value={opts.scale} options={SCALES.map((s) => ({ value: s, label: `${s}×` }))} onChange={(scale) => set({ scale })} />
          )}
          {opts.mode === 'dpi' && (
            <Seg<number> label="DPI" value={opts.dpi} options={DPIS.map((d) => ({ value: d, label: String(d) }))} onChange={(dpi) => set({ dpi })} />
          )}
          <p class="text-sm font-semibold">
            {fmt(L.out, { w: size.width, h: size.height })} {size.limited && <span class="text-warning">{L.limited}</span>}
          </p>
          <Seg<Opts['format']>
            label={L.format}
            value={format}
            options={[
              { value: 'png', label: 'PNG' },
              { value: 'jpeg', label: 'JPG' },
              { value: 'webp', label: 'WebP', disabled: !webpOk },
            ]}
            onChange={(f) => set({ format: f })}
            hint={format === 'jpeg' ? L.jpgBg : undefined}
          />
          {format !== 'jpeg' && <CheckField label={L.bgOn} checked={opts.bg} onChange={(b) => set({ bg: b })} />}
          {(format === 'jpeg' || opts.bg) && <ColorInput label={L.bgColor} value={opts.bgColor} onChange={(bgColor) => set({ bgColor })} />}
          {format !== 'png' && <QualityField locale={locale} value={opts.quality} onChange={(quality) => set({ quality })} />}
        </div>
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn-primary" onClick={convert} disabled={busy}>
          <Icon name="convert" />
          {busy ? ui.processing : L.convert}
        </button>
        <button type="button" class="btn-secondary" onClick={() => (clear(), setSvg(null))} disabled={busy}>
          {L.other}
        </button>
      </div>
      <ErrorMessage messages={error} />
      <ResultCard locale={locale} result={result} />
    </div>
  );
}
