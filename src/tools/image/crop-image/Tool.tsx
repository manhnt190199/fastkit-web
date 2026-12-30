import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { FileKind, Locale } from '@/tools/registry';
import type { CheckedFile } from '@/lib/security/validate-files';
import { Dropzone } from '@/ui/Dropzone';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { DownloadButton } from '@/ui/DownloadButton';
import { describeError } from '@/ui/errors';
import { t } from '@/i18n';
import { formatBytes } from '@/lib/format';
import { withSuffix } from '@/lib/security/filename';
import { createCanvas, decodeImage, EXT_FOR, get2d, type OutputType } from '@/lib/image/decode';
import { clampQuality, keepFormatType } from '@/lib/image/plan';
import { encodeWithFallback } from '@/lib/image/batch';
import { QualityField, Seg, useId, useWebpSupport } from '@/lib/image/controls';
import {
  fitRatio,
  flipRect,
  HANDLES,
  initialRect,
  keyStep,
  moveRect,
  RATIOS,
  resizeBy,
  resizeRect,
  rotateRect,
  setRectField,
  type Handle,
  type Rect,
  type RectField,
} from './logic';

const ACCEPT: FileKind[] = ['jpeg', 'png', 'webp', 'gif', 'bmp', 'avif'];

const T = {
  vi: {
    loading: 'Đang mở ảnh…',
    ratio: 'Tỉ lệ khung',
    free: 'Tự do',
    rotateLeft: 'Xoay trái',
    rotateRight: 'Xoay phải',
    flipH: 'Lật ngang',
    flipV: 'Lật dọc',
    box: 'Khung cắt',
    boxHelp:
      'Kéo khung hoặc các nút tròn để chỉnh. Bàn phím: mũi tên để di chuyển, Shift + mũi tên để đổi kích thước.',
    boxLabel: 'Khung cắt {w} × {h} px tại X {x}, Y {y}. Mũi tên: di chuyển; Shift + mũi tên: đổi kích thước.',
    x: 'X (px)',
    y: 'Y (px)',
    w: 'Rộng (px)',
    h: 'Cao (px)',
    format: 'Định dạng đầu ra',
    keep: 'Giữ nguyên',
    webpOff: 'Trình duyệt này không xuất được WebP.',
    crop: 'Cắt ảnh',
    other: 'Chọn ảnh khác',
    resultAlt: 'Ảnh sau khi cắt, {w} × {h} px',
    resultInfo: '{w} × {h} px · {size}',
    suffix: '-cat',
    canvasLabel: 'Ảnh đang chỉnh',
    handle: {
      nw: 'góc trên trái',
      n: 'cạnh trên',
      ne: 'góc trên phải',
      e: 'cạnh phải',
      se: 'góc dưới phải',
      s: 'cạnh dưới',
      sw: 'góc dưới trái',
      w: 'cạnh trái',
    },
  },
  en: {
    loading: 'Opening image…',
    ratio: 'Aspect ratio',
    free: 'Free',
    rotateLeft: 'Rotate left',
    rotateRight: 'Rotate right',
    flipH: 'Flip horizontal',
    flipV: 'Flip vertical',
    box: 'Crop area',
    boxHelp: 'Drag the frame or its round handles. Keyboard: arrow keys move it, Shift + arrows resize it.',
    boxLabel: 'Crop area {w} × {h} px at X {x}, Y {y}. Arrows move; Shift + arrows resize.',
    x: 'X (px)',
    y: 'Y (px)',
    w: 'Width (px)',
    h: 'Height (px)',
    format: 'Output format',
    keep: 'Same as input',
    webpOff: "This browser can't export WebP.",
    crop: 'Crop image',
    other: 'Choose another image',
    resultAlt: 'Cropped image, {w} × {h} px',
    resultInfo: '{w} × {h} px · {size}',
    suffix: '-cropped',
    canvasLabel: 'Image being edited',
    handle: {
      nw: 'top-left corner',
      n: 'top edge',
      ne: 'top-right corner',
      e: 'right edge',
      se: 'bottom-right corner',
      s: 'bottom edge',
      sw: 'bottom-left corner',
      w: 'left edge',
    },
  },
} as const;

type Fmt = 'keep' | 'jpeg' | 'png' | 'webp';

const fill = (s: string, v: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ''));

/** Xoay/lật ảnh thật (tạo bitmap mới). */
async function transformBitmap(src: ImageBitmap, op: 'cw' | 'ccw' | 'fh' | 'fv'): Promise<ImageBitmap> {
  const swap = op === 'cw' || op === 'ccw';
  const w = swap ? src.height : src.width;
  const h = swap ? src.width : src.height;
  const c = createCanvas(w, h);
  const ctx = get2d(c);
  if (op === 'cw') {
    ctx.translate(w, 0);
    ctx.rotate(Math.PI / 2);
  } else if (op === 'ccw') {
    ctx.translate(0, h);
    ctx.rotate(-Math.PI / 2);
  } else if (op === 'fh') {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  } else {
    ctx.translate(0, h);
    ctx.scale(1, -1);
  }
  ctx.drawImage(src, 0, 0);
  const out = await createImageBitmap(c);
  c.width = 0;
  c.height = 0;
  return out;
}

const HANDLE_POS: Record<Handle, string> = {
  nw: 'left-0 top-0 cursor-nwse-resize',
  n: 'left-1/2 top-0 cursor-ns-resize',
  ne: 'left-full top-0 cursor-nesw-resize',
  e: 'left-full top-1/2 cursor-ew-resize',
  se: 'left-full top-full cursor-nwse-resize',
  s: 'left-1/2 top-full cursor-ns-resize',
  sw: 'left-0 top-full cursor-nesw-resize',
  w: 'left-0 top-1/2 cursor-ew-resize',
};

function CropEditor(props: {
  bitmap: ImageBitmap;
  rect: Rect;
  ratio: number | null;
  onChange: (r: Rect) => void;
  locale: Locale;
}) {
  const { bitmap, rect, ratio, onChange } = props;
  const L = T[props.locale];
  const W = bitmap.width;
  const H = bitmap.height;
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [avail, setAvail] = useState(0);
  const drag = useRef<{ mode: 'move' | Handle; x: number; y: number; start: Rect } | null>(null);

  // Đo chiều rộng khả dụng (đáp ứng xoay màn hình, đổi cỡ cửa sổ)
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const measure = () => setAvail(el.clientWidth);
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);

  const maxH = typeof window !== 'undefined' ? Math.max(240, Math.min(window.innerHeight * 0.65, 720)) : 480;
  const scale = avail ? Math.min(avail / W, maxH / H, 4) : 0;
  const dw = Math.max(1, Math.round(W * scale));
  const dh = Math.max(1, Math.round(H * scale));

  useEffect(() => {
    const c = canvas.current;
    if (!c || !scale) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(dw * dpr);
    c.height = Math.round(dh * dpr);
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, c.width, c.height);
  }, [bitmap, dw, dh, scale]);

  const onDown = (mode: 'move' | Handle) => (e: PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    drag.current = { mode, x: e.clientX, y: e.clientY, start: rect };
  };
  const onMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || !scale) return;
    const dx = (e.clientX - d.x) / scale;
    const dy = (e.clientY - d.y) / scale;
    onChange(
      d.mode === 'move' ? moveRect(d.start, dx, dy, W, H) : resizeRect(d.start, d.mode, dx, dy, ratio, W, H),
    );
  };
  const onUp = () => {
    drag.current = null;
  };

  const onKey = (e: KeyboardEvent) => {
    const step = keyStep(W, H);
    const dir: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const d = dir[e.key];
    if (!d) return;
    e.preventDefault();
    onChange(e.shiftKey ? resizeBy(rect, d[0], d[1], ratio, W, H) : moveRect(rect, d[0], d[1], W, H));
  };

  const pos = (v: number) => `${v * scale}px`;

  return (
    <div ref={wrap} class="w-full">
      {scale > 0 && (
        <div
          class="relative mx-auto touch-none overflow-hidden rounded-lg select-none"
          style={{ width: `${dw}px`, height: `${dh}px` }}
        >
          <canvas
            ref={canvas}
            class="checker block"
            style={{ width: `${dw}px`, height: `${dh}px` }}
            role="img"
            aria-label={L.canvasLabel}
          />
          <div
            role="group"
            tabIndex={0}
            aria-label={fill(L.boxLabel, rect as unknown as Record<string, number>)}
            class="absolute cursor-move touch-none border-2 border-white shadow-[0_0_0_9999px_rgb(0_0_0/0.55)]"
            style={{ left: pos(rect.x), top: pos(rect.y), width: pos(rect.w), height: pos(rect.h) }}
            onPointerDown={onDown('move')}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onKeyDown={onKey}
          >
            {/* Lưới 1/3 giúp căn bố cục */}
            <span
              class="pointer-events-none absolute inset-y-0 left-1/3 w-px bg-white/50"
              aria-hidden="true"
            />
            <span
              class="pointer-events-none absolute inset-y-0 left-2/3 w-px bg-white/50"
              aria-hidden="true"
            />
            <span
              class="pointer-events-none absolute inset-x-0 top-1/3 h-px bg-white/50"
              aria-hidden="true"
            />
            <span
              class="pointer-events-none absolute inset-x-0 top-2/3 h-px bg-white/50"
              aria-hidden="true"
            />
            {HANDLES.map((h) => (
              <span
                key={h}
                aria-hidden="true"
                title={L.handle[h]}
                class={`absolute -m-4 flex h-8 w-8 touch-none items-center justify-center ${HANDLE_POS[h]}`}
                onPointerDown={onDown(h)}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
              >
                <span class="bg-primary h-4 w-4 rounded-full border-2 border-white shadow" />
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function RectInput(props: { label: string; value: number; onCommit: (v: number) => void }) {
  const id = useId('r');
  return (
    <div>
      <label for={id} class="label">
        {props.label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={0}
        step={1}
        class="field"
        value={props.value}
        onChange={(e) => {
          const v = Number(e.currentTarget.value);
          if (e.currentTarget.value.trim() !== '' && Number.isFinite(v)) props.onCommit(v);
          else e.currentTarget.value = String(props.value);
        }}
      />
    </div>
  );
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const webpOk = useWebpSupport();
  const [file, setFile] = useState<CheckedFile | null>(null);
  const [bmp, setBmp] = useState<ImageBitmap | null>(null);
  const [rect, setRect] = useState<Rect>({ x: 0, y: 0, w: 1, h: 1 });
  const [ratioId, setRatioId] = useState('free');
  const [format, setFormat] = useState<Fmt>('keep');
  const [quality, setQuality] = useState(0.92);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    blob: Blob;
    url: string;
    w: number;
    h: number;
    name: string;
  } | null>(null);
  const bmpRef = useRef<ImageBitmap | null>(null);
  const urlRef = useRef<string | null>(null);

  const ratio = RATIOS.find((r) => r.id === ratioId)?.value ?? null;

  const setBitmap = (b: ImageBitmap | null) => {
    bmpRef.current?.close();
    bmpRef.current = b;
    setBmp(b);
  };
  const setResultUrl = (r: typeof result) => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = r?.url ?? null;
    setResult(r);
  };

  useEffect(
    () => () => {
      bmpRef.current?.close();
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    [],
  );

  const open = async (files: CheckedFile[]) => {
    const f = files[0];
    if (!f) return;
    setError(null);
    setBusy(true);
    setResultUrl(null);
    try {
      const b = await decodeImage(f.file, f.kind);
      setFile(f);
      setBitmap(b);
      setRect(initialRect(b.width, b.height, ratio));
    } catch (e) {
      setError(describeError(e, ui, f.file.name));
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setBitmap(null);
    setFile(null);
    setResultUrl(null);
    setError(null);
  };

  const transform = async (op: 'cw' | 'ccw' | 'fh' | 'fv') => {
    if (!bmp || busy) return;
    setBusy(true);
    try {
      const W = bmp.width;
      const H = bmp.height;
      const next = await transformBitmap(bmp, op);
      let r =
        op === 'cw'
          ? rotateRect(rect, W, H, 1)
          : op === 'ccw'
            ? rotateRect(rect, W, H, -1)
            : flipRect(rect, W, H, op === 'fh' ? 'h' : 'v');
      if (ratio && (op === 'cw' || op === 'ccw')) r = fitRatio(r, ratio, next.width, next.height);
      setBitmap(next);
      setRect(r);
      setResultUrl(null);
    } catch (e) {
      setError(describeError(e, ui));
    } finally {
      setBusy(false);
    }
  };

  const outType: OutputType | null = file
    ? format === 'keep'
      ? keepFormatType(file.kind, webpOk !== false)
      : format === 'webp' && webpOk === false
        ? 'image/jpeg'
        : ({ jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' } as const)[format]
    : null;

  const crop = async () => {
    if (!bmp || !file || !outType) return;
    setBusy(true);
    setError(null);
    try {
      const r = rect;
      // Chỉ sao chép vùng cần cắt rồi chuyển sang worker để mã hoá (không khoá giao diện).
      const blob = await encodeWithFallback(() => createImageBitmap(bmp, r.x, r.y, r.w, r.h), {
        outW: r.w,
        outH: r.h,
        sx: 0,
        sy: 0,
        sw: r.w,
        sh: r.h,
        type: outType,
        quality: outType === 'image/png' ? undefined : clampQuality(quality),
        background: outType === 'image/jpeg' ? '#ffffff' : undefined,
      });
      setResultUrl({
        blob,
        url: URL.createObjectURL(blob),
        w: r.w,
        h: r.h,
        name: withSuffix(file.file.name || 'image', L.suffix, EXT_FOR[outType]),
      });
    } catch (e) {
      setError(describeError(e, ui, file.file.name));
    } finally {
      setBusy(false);
    }
  };

  if (!bmp) {
    return (
      <div class="space-y-3">
        <Dropzone locale={locale} accept={ACCEPT} onFiles={open} toolId={toolId} paste disabled={busy} />
        {busy && (
          <p class="hint" aria-live="polite">
            {L.loading}
          </p>
        )}
        <ErrorMessage messages={error} />
      </div>
    );
  }

  const W = bmp.width;
  const H = bmp.height;
  const field = (f: RectField) => (v: number) => {
    setRect(setRectField(rect, f, v, ratio, W, H));
    setResultUrl(null);
  };

  return (
    <div class="space-y-6">
      <div class="card space-y-4 p-3 sm:p-4">
        <div class="flex flex-wrap gap-2">
          <button type="button" class="btn-secondary btn-sm" onClick={() => transform('ccw')} disabled={busy}>
            <Icon name="rotate" size={16} class="-scale-x-100" />
            {L.rotateLeft}
          </button>
          <button type="button" class="btn-secondary btn-sm" onClick={() => transform('cw')} disabled={busy}>
            <Icon name="rotate" size={16} />
            {L.rotateRight}
          </button>
          <button type="button" class="btn-secondary btn-sm" onClick={() => transform('fh')} disabled={busy}>
            ⇋ {L.flipH}
          </button>
          <button type="button" class="btn-secondary btn-sm" onClick={() => transform('fv')} disabled={busy}>
            ⇵ {L.flipV}
          </button>
        </div>
        <CropEditor
          bitmap={bmp}
          rect={rect}
          ratio={ratio}
          locale={locale}
          onChange={(r) => {
            setRect(r);
            if (result) setResultUrl(null);
          }}
        />
        <p class="hint">{L.boxHelp}</p>
      </div>

      <div class="card space-y-5 p-4 sm:p-5">
        <Seg<string>
          label={L.ratio}
          value={ratioId}
          options={RATIOS.map((r) => ({ value: r.id, label: r.id === 'free' ? L.free : r.id }))}
          onChange={(id) => {
            setRatioId(id);
            const v = RATIOS.find((r) => r.id === id)?.value ?? null;
            setRect(fitRatio(rect, v, W, H));
            setResultUrl(null);
          }}
        />
        <fieldset>
          <legend class="label">
            {L.box} ({W} × {H} px)
          </legend>
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <RectInput label={L.x} value={rect.x} onCommit={field('x')} />
            <RectInput label={L.y} value={rect.y} onCommit={field('y')} />
            <RectInput label={L.w} value={rect.w} onCommit={field('w')} />
            <RectInput label={L.h} value={rect.h} onCommit={field('h')} />
          </div>
        </fieldset>
        <Seg<Fmt>
          label={L.format}
          value={format}
          options={[
            {
              value: 'keep',
              label: `${L.keep}${outType && format === 'keep' ? ` (${EXT_FOR[outType].toUpperCase()})` : ''}`,
            },
            { value: 'jpeg', label: 'JPG' },
            { value: 'png', label: 'PNG' },
            { value: 'webp', label: 'WebP', disabled: webpOk === false },
          ]}
          onChange={(f) => {
            setFormat(f);
            setResultUrl(null);
          }}
          hint={webpOk === false ? L.webpOff : undefined}
        />
        {outType !== 'image/png' && <QualityField locale={locale} value={quality} onChange={setQuality} />}
      </div>

      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn-primary" onClick={crop} disabled={busy}>
          <Icon name="crop" />
          {busy ? ui.processing : L.crop}
        </button>
        <button type="button" class="btn-secondary" onClick={reset} disabled={busy}>
          {L.other}
        </button>
      </div>

      <ErrorMessage messages={error} />

      <div aria-live="polite">
        {result && (
          <div class="card space-y-3 p-4">
            <img
              src={result.url}
              alt={fill(L.resultAlt, { w: result.w, h: result.h })}
              width={result.w}
              height={result.h}
              class="checker mx-auto h-auto max-h-96 w-auto max-w-full rounded-lg object-contain"
            />
            <p class="text-muted text-center text-sm">
              {fill(L.resultInfo, { w: result.w, h: result.h, size: formatBytes(result.blob.size, locale) })}
            </p>
            <div class="flex flex-wrap justify-center gap-2">
              <DownloadButton blob={result.blob} filename={result.name} locale={locale} />
              <button type="button" class="btn-secondary" onClick={reset}>
                <Icon name="refresh" />
                {ui.reset}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
