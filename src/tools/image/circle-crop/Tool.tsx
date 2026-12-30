import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { FileKind } from '@/tools/registry';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t } from '@/i18n';
import { Seg, useStoredOptions, useWebpSupport } from '@/lib/image/controls';
import { withSuffix } from '@/lib/security/filename';
import { ctx2d, makeCanvas, release, toBlob } from '@/lib/image-kit/canvas';
import { ImagePicker, OtherImageButton, RangeField, ResultCard, useBlobResult, useSingleImage, useWidth } from '@/lib/image-kit/ui';
import { roundedRectPath } from '@/lib/image-kit/shapes';
import {
  initialSquare,
  MAX_ZOOM,
  outputSize,
  pan,
  ROUNDED_RATIO,
  setZoom,
  SIZES,
  zoomOf,
  type Shape,
  type Square,
} from './logic';

const ACCEPT: FileKind[] = ['jpeg', 'png', 'webp', 'gif', 'bmp', 'avif', 'heic'];

const T = {
  vi: {
    shape: 'Hình dạng',
    circle: 'Tròn',
    rounded: 'Bo góc',
    square: 'Vuông',
    zoom: 'Phóng to',
    size: 'Kích thước ảnh tải về',
    original: 'Theo ảnh gốc',
    format: 'Định dạng',
    view: 'Khung cắt. Kéo để di chuyển ảnh, lăn chuột để phóng to. Bàn phím: mũi tên để di chuyển, + và − để phóng to, thu nhỏ.',
    help: 'Kéo ảnh để đặt khuôn mặt vào giữa vòng tròn, kéo thanh “Phóng to” hoặc lăn chuột để chỉnh độ lớn. Bàn phím: mũi tên, phím + và −.',
    crop: 'Cắt ảnh',
    suffix: '-avatar',
    pngNote: 'PNG/WebP giữ phần ngoài hình tròn trong suốt.',
  },
  en: {
    shape: 'Shape',
    circle: 'Circle',
    rounded: 'Rounded',
    square: 'Square',
    zoom: 'Zoom',
    size: 'Download size',
    original: 'Original pixels',
    format: 'Format',
    view: 'Crop area. Drag to move the image, scroll to zoom. Keyboard: arrow keys move, + and − zoom.',
    help: 'Drag the image to center the face in the circle; use the Zoom slider or your mouse wheel to adjust. Keyboard: arrow keys, + and −.',
    crop: 'Crop image',
    suffix: '-avatar',
    pngNote: 'PNG/WebP keep the area outside the circle transparent.',
  },
} as const;

interface Opts {
  shape: Shape;
  size: number | 'original';
  format: 'png' | 'webp';
}
const sanitize = (v: unknown): Opts => {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<Opts>;
  return {
    shape: o.shape === 'rounded' || o.shape === 'square' ? o.shape : 'circle',
    size: o.size === 'original' || (SIZES as readonly number[]).includes(o.size as number) ? (o.size as Opts['size']) : 512,
    format: o.format === 'webp' ? 'webp' : 'png',
  };
};

function shapePath(ctx: CanvasRenderingContext2D, shape: Shape, x: number, y: number, s: number) {
  if (shape === 'circle') {
    ctx.beginPath();
    ctx.arc(x + s / 2, y + s / 2, s / 2, 0, Math.PI * 2);
    ctx.closePath();
  } else roundedRectPath(ctx, x, y, s, s, shape === 'rounded' ? s * ROUNDED_RATIO : 0);
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const webpOk = useWebpSupport() !== false;
  const img = useSingleImage(locale);
  const { result, set: setResult, clear } = useBlobResult();
  const [opts, setOpts] = useStoredOptions('circle-crop:opts', sanitize);
  const [sq, setSq] = useState<Square>({ x: 0, y: 0, s: 1 });
  const wrap = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number; start: Square } | null>(null);
  const avail = useWidth(wrap);
  const V = Math.max(160, Math.min(avail || 320, 440));
  const bmp = img.bmp;
  const W = bmp?.width ?? 1;
  const H = bmp?.height ?? 1;

  useEffect(() => {
    if (bmp) setSq(initialSquare(bmp.width, bmp.height));
  }, [bmp]);

  useEffect(() => {
    const c = view.current;
    if (!c || !bmp) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(V * dpr);
    c.height = Math.round(V * dpr);
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const n = c.width;
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, n, n);
    ctx.drawImage(bmp, sq.x, sq.y, sq.s, sq.s, 0, 0, n, n);
    // Làm tối phần nằm ngoài hình
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, n, n);
    shapePath(ctx, opts.shape, 0, 0, n);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fill('evenodd');
    ctx.restore();
    ctx.lineWidth = 2 * dpr;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    shapePath(ctx, opts.shape, dpr, dpr, n - 2 * dpr);
    ctx.stroke();
  }, [bmp, sq, V, opts.shape]);

  const update = (q: Square) => {
    setSq(q);
    clear();
  };

  const onDown = (e: PointerEvent) => {
    e.preventDefault();
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, start: sq };
  };
  const onMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    update(pan(d.start, e.clientX - d.x, e.clientY - d.y, V, W, H));
  };
  const onUp = () => {
    drag.current = null;
  };
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const ax = (e.clientX - r.left) / r.width;
    const ay = (e.clientY - r.top) / r.height;
    update(setZoom(sq, W, H, zoomOf(sq, W, H) * (e.deltaY < 0 ? 1.1 : 1 / 1.1), ax, ay));
  };
  const onKey = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 40 : 8;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [step, 0],
      ArrowRight: [-step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    const m = moves[e.key];
    if (m) {
      e.preventDefault();
      update(pan(sq, m[0], m[1], V, W, H));
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      update(setZoom(sq, W, H, zoomOf(sq, W, H) * 1.1));
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      update(setZoom(sq, W, H, zoomOf(sq, W, H) / 1.1));
    }
  };

  const crop = async () => {
    if (!bmp || !img.file) return;
    img.setBusy(true);
    img.setError(null);
    const N = outputSize(opts.size, sq);
    const c = makeCanvas(N, N);
    try {
      const ctx = ctx2d(c);
      shapePath(ctx, opts.shape, 0, 0, N);
      ctx.clip();
      ctx.drawImage(bmp, sq.x, sq.y, sq.s, sq.s, 0, 0, N, N);
      const type = opts.format === 'webp' && webpOk ? 'image/webp' : 'image/png';
      const blob = await toBlob(c, type, 0.92);
      setResult({
        blob,
        name: withSuffix(img.file.file.name || 'image', `${L.suffix}-${N}`, type === 'image/webp' ? 'webp' : 'png'),
        w: N,
        h: N,
      });
    } catch (e) {
      img.setError(describeError(e, ui, img.file.file.name));
    } finally {
      release(c);
      img.setBusy(false);
    }
  };

  if (!bmp) {
    return (
      <ImagePicker
        locale={locale}
        toolId={toolId}
        accept={ACCEPT}
        busy={img.busy}
        error={img.error}
        onFiles={(f) => (clear(), void img.open(f))}
      />
    );
  }

  const zoom = zoomOf(sq, W, H);

  return (
    <div class="space-y-6">
      <div class="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div ref={wrap} class="card flex flex-col items-center gap-3 p-3 sm:p-4">
          <canvas
            ref={view}
            tabIndex={0}
            role="img"
            aria-label={L.view}
            class="checker block cursor-grab touch-none rounded-lg select-none active:cursor-grabbing"
            style={{ width: `${V}px`, height: `${V}px` }}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onWheel={onWheel}
            onKeyDown={onKey}
          />
          <p class="hint">{L.help}</p>
        </div>
        <div class="card space-y-5 p-4 sm:p-5">
          <RangeField
            label={L.zoom}
            value={Math.round(zoom * 100) / 100}
            min={1}
            max={MAX_ZOOM}
            step={0.05}
            display={(v) => `${v.toFixed(2)}×`}
            onChange={(z) => update(setZoom(sq, W, H, z))}
          />
          <Seg<Shape>
            label={L.shape}
            value={opts.shape}
            options={[
              { value: 'circle', label: L.circle },
              { value: 'rounded', label: L.rounded },
              { value: 'square', label: L.square },
            ]}
            onChange={(shape) => (setOpts({ shape }), clear())}
          />
          <Seg<number | 'original'>
            label={L.size}
            value={opts.size}
            options={[
              ...SIZES.map((s) => ({ value: s as number | 'original', label: `${s}` })),
              { value: 'original', label: `${L.original} (${outputSize('original', sq)})` },
            ]}
            onChange={(size) => (setOpts({ size }), clear())}
          />
          <Seg<'png' | 'webp'>
            label={L.format}
            value={opts.format}
            options={[
              { value: 'png', label: 'PNG' },
              { value: 'webp', label: 'WebP', disabled: !webpOk },
            ]}
            onChange={(format) => (setOpts({ format }), clear())}
            hint={L.pngNote}
          />
        </div>
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn-primary" onClick={crop} disabled={img.busy}>
          <Icon name="crop" />
          {img.busy ? ui.processing : L.crop}
        </button>
        <OtherImageButton locale={locale} onClick={() => (clear(), img.reset())} disabled={img.busy} />
      </div>
      <ErrorMessage messages={img.error} />
      <ResultCard locale={locale} result={result} onReset={() => (clear(), img.reset())} />
    </div>
  );
}
