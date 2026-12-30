import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { FileKind } from '@/tools/registry';
import type { CheckedFile } from '@/lib/security/validate-files';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { CopyButton } from '@/ui/CopyButton';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t } from '@/i18n';
import { decodeImage } from '@/lib/image/decode';
import { rasterizeSvg } from '@/lib/image/svg';
import { Seg, useId, useStoredOptions } from '@/lib/image/controls';
import { downloadBlob } from '@/lib/download';
import { makeZip } from '@/lib/zip';
import { ctx2d, drawDownscaled, makeCanvas, release, toBlob } from '@/lib/image-kit/canvas';
import { roundedRectPath } from '@/lib/image-kit/shapes';
import { ColorInput, ImagePicker, OtherImageButton, PreviewCanvas, RangeField, useSingleImage } from '@/lib/image-kit/ui';
import { encodeIco } from '@/lib/image/icon-formats';
import { fitInSquare, htmlSnippet, ICO_SIZES, PNG_FILES, webManifest } from './logic';

const ACCEPT: FileKind[] = ['png', 'jpeg', 'webp', 'svg', 'gif', 'bmp', 'avif'];

const T = {
  vi: {
    drop: 'Thả logo hoặc ảnh vuông (PNG, SVG…)',
    padding: 'Khoảng đệm',
    background: 'Nền',
    transparent: 'Trong suốt',
    color: 'Màu',
    bgColor: 'Màu nền',
    radius: 'Bo góc nền',
    name: 'Tên trang web (cho web manifest, không bắt buộc)',
    preview: 'Xem trước favicon',
    make: 'Tạo bộ favicon',
    zip: 'Tải bộ favicon (.zip)',
    ico: 'Tải favicon.ico',
    files: 'Các file đã tạo',
    html: 'Dán đoạn này vào thẻ <head> của trang web',
    copyHtml: 'Sao chép HTML',
    appleNote: 'Ảnh apple-touch-icon luôn có nền (trắng nếu bạn chọn trong suốt) vì iPhone tô đen vùng trong suốt.',
    small: 'Ảnh nhỏ hơn 512 px nên favicon cỡ lớn có thể bị mờ. Nên dùng ảnh từ 512 px trở lên hoặc SVG.',
    tabSample: 'Trang web của bạn',
  },
  en: {
    drop: 'Drop a logo or square image (PNG, SVG…)',
    padding: 'Padding',
    background: 'Background',
    transparent: 'Transparent',
    color: 'Color',
    bgColor: 'Background color',
    radius: 'Background corner radius',
    name: 'Website name (for the web manifest, optional)',
    preview: 'Favicon preview',
    make: 'Generate favicons',
    zip: 'Download favicon pack (.zip)',
    ico: 'Download favicon.ico',
    files: 'Generated files',
    html: 'Paste this into the <head> of your page',
    copyHtml: 'Copy HTML',
    appleNote: 'The apple-touch-icon always gets a background (white if you chose transparent) because iPhones fill transparency with black.',
    small: 'The image is smaller than 512 px, so large icons may look soft. Use 512 px or larger, or an SVG.',
    tabSample: 'Your website',
  },
} as const;

interface Opts {
  padding: number;
  background: 'transparent' | 'color';
  bgColor: string;
  radius: number;
  name: string;
}
const sanitize = (v: unknown): Opts => {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<Opts>;
  const n = (x: unknown, lo: number, hi: number, d: number) => {
    const k = Number(x);
    return Number.isFinite(k) ? Math.max(lo, Math.min(hi, k)) : d;
  };
  return {
    padding: n(o.padding, 0, 30, 0),
    background: o.background === 'color' ? 'color' : 'transparent',
    bgColor: typeof o.bgColor === 'string' && /^#[0-9a-f]{6}$/i.test(o.bgColor) ? o.bgColor : '#ffffff',
    radius: n(o.radius, 0, 50, 0),
    name: typeof o.name === 'string' ? o.name.slice(0, 60) : '',
  };
};

function renderIcon(src: ImageBitmap, size: number, o: Opts, forceBg = false): HTMLCanvasElement {
  const c = makeCanvas(size, size);
  const ctx = ctx2d(c);
  const bg = o.background === 'color' || forceBg;
  if (bg || o.radius > 0) {
    roundedRectPath(ctx, 0, 0, size, size, (size * o.radius) / 100);
    if (bg) {
      ctx.fillStyle = o.background === 'color' ? o.bgColor : '#ffffff';
      ctx.fill();
    }
    ctx.clip();
  }
  const r = fitInSquare(src.width, src.height, size, o.padding);
  drawDownscaled(ctx, src, r.x, r.y, r.w, r.h);
  return c;
}

interface Out {
  name: string;
  blob: Blob;
  url: string;
  size: number;
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const img = useSingleImage(locale);
  const [opts, set] = useStoredOptions('favicon-generator:opts', sanitize);
  const [outs, setOuts] = useState<Out[]>([]);
  const [ico, setIco] = useState<Blob | null>(null);
  const urls = useRef<string[]>([]);
  const nameId = useId('fav');

  const free = () => {
    urls.current.forEach((u) => URL.revokeObjectURL(u));
    urls.current = [];
    setOuts([]);
    setIco(null);
  };
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);
  const change = (p: Partial<Opts>) => {
    set(p);
    free();
  };

  const open = (files: CheckedFile[]) => {
    free();
    void img.open(files, async (f) => {
      const b = await decodeImage(f.file, f.kind);
      // SVG nhỏ → raster lại ở 1024 px cho nét (vẫn chỉ nạp qua <img>, không chèn SVG vào trang)
      if (f.kind === 'svg' && Math.max(b.width, b.height) < 1024) {
        const k = 1024 / Math.max(b.width, b.height);
        b.close();
        return rasterizeSvg(f.file, k);
      }
      return b;
    });
  };

  const make = async () => {
    const src = img.bmp;
    if (!src) return;
    img.setBusy(true);
    img.setError(null);
    free();
    try {
      const list: Out[] = [];
      const pngs = new Map<number, Uint8Array>();
      for (const f of PNG_FILES) {
        const c = renderIcon(src, f.size, opts, f.opaque);
        try {
          const blob = await toBlob(c, 'image/png');
          const url = URL.createObjectURL(blob);
          urls.current.push(url);
          list.push({ name: f.name, blob, url, size: f.size });
          if (!f.opaque) pngs.set(f.size, new Uint8Array(await blob.arrayBuffer()));
        } finally {
          release(c);
        }
      }
      const icoBytes = encodeIco(ICO_SIZES.map((s) => ({ size: s, data: pngs.get(s)! })));
      setIco(new Blob([icoBytes as BlobPart], { type: 'image/x-icon' }));
      setOuts(list);
    } catch (e) {
      img.setError(describeError(e, ui, img.file?.file.name));
    } finally {
      img.setBusy(false);
    }
  };

  const zip = async () => {
    if (!ico) return;
    const theme = opts.background === 'color' ? opts.bgColor : '#ffffff';
    const files = [
      { name: 'favicon.ico', blob: ico },
      ...outs.map((o) => ({ name: o.name, blob: o.blob })),
      { name: 'site.webmanifest', blob: new Blob([webManifest(opts.name, theme, theme)], { type: 'application/manifest+json' }) },
      { name: 'favicon-html.txt', blob: new Blob([htmlSnippet()], { type: 'text/plain' }) },
    ];
    try {
      downloadBlob(await makeZip(files), 'favicon.zip');
    } catch (e) {
      img.setError(describeError(e, ui));
    }
  };

  if (!img.bmp) {
    return <ImagePicker locale={locale} toolId={toolId} accept={ACCEPT} busy={img.busy} error={img.error} onFiles={open} title={L.drop} />;
  }
  const src = img.bmp;
  const tooSmall = Math.max(src.width, src.height) < 512;

  return (
    <div class="space-y-6">
      <div class="grid gap-4 md:grid-cols-2">
        <div class="card flex flex-col items-center justify-center gap-4 p-4">
          <PreviewCanvas label={L.preview} deps={[src, opts.padding, opts.background, opts.bgColor, opts.radius]} render={() => renderIcon(src, 256, opts)} maxHeight={200} />
          {/* Mô phỏng tab trình duyệt ở kích thước thật 16/32 px */}
          <div class="border-line bg-bg flex items-center gap-2 rounded-t-lg border px-3 py-2 text-sm" aria-hidden="true">
            <PreviewCanvas label="" deps={[src, opts.padding, opts.background, opts.bgColor, opts.radius]} render={() => renderIcon(src, 32, opts)} maxHeight={16} checker={false} />
            <span class="max-w-40 truncate">{opts.name || L.tabSample}</span>
            <Icon name="x" size={14} />
          </div>
        </div>
        <div class="card space-y-5 p-4 sm:p-5">
          <RangeField label={L.padding} value={opts.padding} min={0} max={30} unit="%" onChange={(padding) => change({ padding })} />
          <div class="flex flex-wrap items-end gap-4">
            <Seg<'transparent' | 'color'>
              label={L.background}
              value={opts.background}
              options={[
                { value: 'transparent', label: L.transparent },
                { value: 'color', label: L.color },
              ]}
              onChange={(background) => change({ background })}
            />
            {opts.background === 'color' && <ColorInput label={L.bgColor} value={opts.bgColor} onChange={(bgColor) => change({ bgColor })} />}
          </div>
          <RangeField label={L.radius} value={opts.radius} min={0} max={50} unit="%" onChange={(radius) => change({ radius })} />
          <div>
            <label for={nameId} class="label">
              {L.name}
            </label>
            <input id={nameId} class="field" maxLength={60} value={opts.name} onInput={(e) => set({ name: e.currentTarget.value })} />
          </div>
          <p class="hint">{L.appleNote}</p>
        </div>
      </div>
      {tooSmall && <p class="alert-warning">{L.small}</p>}

      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn-primary" onClick={make} disabled={img.busy}>
          <Icon name="star" />
          {img.busy ? ui.processing : L.make}
        </button>
        <OtherImageButton locale={locale} onClick={() => (free(), img.reset())} disabled={img.busy} />
      </div>
      <ErrorMessage messages={img.error} />

      <div aria-live="polite">
        {outs.length > 0 && ico && (
          <div class="card space-y-4 p-4">
            <h2 class="text-lg font-semibold">{L.files}</h2>
            <ul class="flex flex-wrap items-end gap-4">
              {outs.map((o) => (
                <li key={o.name} class="flex flex-col items-center gap-1 text-center">
                  <img
                    src={o.url}
                    alt={o.name}
                    width={o.size}
                    height={o.size}
                    class="checker rounded"
                    style={{ width: `${Math.min(96, Math.max(16, o.size))}px`, height: `${Math.min(96, Math.max(16, o.size))}px` }}
                  />
                  <span class="text-muted text-xs">{o.name}</span>
                </li>
              ))}
            </ul>
            <div class="flex flex-wrap gap-2">
              <button type="button" class="btn-primary" onClick={zip}>
                <Icon name="download" />
                {L.zip}
              </button>
              <button type="button" class="btn-secondary" onClick={() => downloadBlob(ico, 'favicon.ico')}>
                <Icon name="download" />
                {L.ico}
              </button>
            </div>
            <div class="space-y-2">
              <p class="label">{L.html}</p>
              <pre class="bg-bg border-line overflow-x-auto rounded-lg border p-3 text-xs">
                <code>{htmlSnippet()}</code>
              </pre>
              <CopyButton text={htmlSnippet()} locale={locale} label={L.copyHtml} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
