import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { FileKind } from '@/tools/registry';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t, fmt } from '@/i18n';
import { QualityField, Seg, useId, useStoredOptions, useWebpSupport } from '@/lib/image/controls';
import { withSuffix } from '@/lib/security/filename';
import { ctx2d, downscale, drawDownscaled, makeCanvas, release, toBlob } from '@/lib/image-kit/canvas';
import { ColorInput, ImagePicker, NumberField, OtherImageButton, ResultCard, useBlobResult, useSingleImage } from '@/lib/image-kit/ui';
import { clampSize, containRect, coverCrop, dragFocus, PRESETS } from './logic';

const ACCEPT: FileKind[] = ['jpeg', 'png', 'webp', 'gif', 'bmp', 'avif', 'heic'];

const T = {
  vi: {
    preset: 'Kích thước',
    custom: 'Tuỳ chỉnh',
    w: 'Rộng (px)',
    h: 'Cao (px)',
    mode: 'Cách đưa ảnh vào khung',
    fill: 'Lấp đầy (cắt bớt)',
    fit: 'Vừa khung (giữ trọn ảnh)',
    bg: 'Phần nền trống',
    blur: 'Ảnh mờ',
    color: 'Màu',
    bgColor: 'Màu nền',
    format: 'Định dạng',
    preview: 'Xem trước. Ở chế độ lấp đầy: kéo ảnh hoặc dùng phím mũi tên để chọn phần được giữ lại.',
    dragHint: 'Kéo ảnh trong khung (hoặc Tab tới ảnh rồi dùng phím mũi tên) để chọn phần giữ lại.',
    make: 'Tạo ảnh {w} × {h}',
    suffix: '-{id}',
    note: 'Kích thước trong danh sách là cỡ phổ biến để tham khảo; các nền tảng có thể đổi quy định, hãy kiểm tra lại khi cần.',
  },
  en: {
    preset: 'Size',
    custom: 'Custom',
    w: 'Width (px)',
    h: 'Height (px)',
    mode: 'How to fit the photo',
    fill: 'Fill (crop)',
    fit: 'Fit (keep whole photo)',
    bg: 'Empty background',
    blur: 'Blurred photo',
    color: 'Color',
    bgColor: 'Background color',
    format: 'Format',
    preview: 'Preview. In fill mode, drag the photo or use the arrow keys to choose what stays in frame.',
    dragHint: 'Drag the photo inside the frame (or Tab to it and use the arrow keys) to choose what stays.',
    make: 'Create {w} × {h} image',
    suffix: '-{id}',
    note: 'Sizes listed are common references; platforms change their specs from time to time, so double-check when it matters.',
  },
} as const;

interface Opts {
  preset: string;
  cw: number;
  ch: number;
  mode: 'fill' | 'fit';
  bg: 'blur' | 'color';
  bgColor: string;
  format: 'jpeg' | 'png' | 'webp';
  quality: number;
}
const sanitize = (v: unknown): Opts => {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<Opts>;
  return {
    preset: o.preset === 'custom' || PRESETS.some((p) => p.id === o.preset) ? (o.preset as string) : 'fb-post',
    cw: clampSize(Number(o.cw) || 1200),
    ch: clampSize(Number(o.ch) || 630),
    mode: o.mode === 'fit' ? 'fit' : 'fill',
    bg: o.bg === 'color' ? 'color' : 'blur',
    bgColor: typeof o.bgColor === 'string' && /^#[0-9a-f]{6}$/i.test(o.bgColor) ? o.bgColor : '#ffffff',
    format: o.format === 'png' || o.format === 'webp' ? o.format : 'jpeg',
    quality: typeof o.quality === 'number' && o.quality >= 0.1 && o.quality <= 1 ? o.quality : 0.9,
  };
};

function render(src: ImageBitmap, dw: number, dh: number, o: Opts, focus: { x: number; y: number }): HTMLCanvasElement {
  const c = makeCanvas(dw, dh);
  const ctx = ctx2d(c);
  if (o.mode === 'fill') {
    const r = coverCrop(src.width, src.height, dw, dh, focus.x, focus.y);
    ctx.drawImage(src, r.x, r.y, r.w, r.h, 0, 0, dw, dh);
    return c;
  }
  if (o.bg === 'color') {
    ctx.fillStyle = o.bgColor;
    ctx.fillRect(0, 0, dw, dh);
  } else {
    // Nền mờ: thu thật nhỏ rồi phóng to lại (mờ tự nhiên, chạy được trên mọi trình duyệt)
    const r = coverCrop(src.width, src.height, dw, dh);
    const tw = Math.max(2, Math.round(dw / 32));
    const th = Math.max(2, Math.round(dh / 32));
    const tiny = makeCanvas(tw, th);
    try {
      const tctx = ctx2d(tiny);
      tctx.drawImage(src, r.x, r.y, r.w, r.h, 0, 0, tw, th);
      ctx.drawImage(tiny, 0, 0, dw, dh);
    } finally {
      release(tiny);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(0, 0, dw, dh);
  }
  const r = containRect(src.width, src.height, dw, dh);
  drawDownscaled(ctx, src, r.x, r.y, r.w, r.h);
  return c;
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const webpOk = useWebpSupport() !== false;
  const img = useSingleImage(locale);
  const { result, set: setResult, clear } = useBlobResult();
  const [opts, setOpts] = useStoredOptions('social-image-resizer:opts', sanitize);
  const [focus, setFocus] = useState({ x: 0.5, y: 0.5 });
  const [small, setSmall] = useState<ImageBitmap | null>(null);
  const view = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number; crop: ReturnType<typeof coverCrop> } | null>(null);
  const selId = useId('sz');
  const bmp = img.bmp;

  const preset = PRESETS.find((p) => p.id === opts.preset);
  const dw = preset ? preset.w : opts.cw;
  const dh = preset ? preset.h : opts.ch;
  const set = (p: Partial<Opts>) => {
    setOpts(p);
    clear();
  };

  useEffect(() => {
    let alive = true;
    let made: ImageBitmap | null = null;
    setSmall(null);
    setFocus({ x: 0.5, y: 0.5 });
    if (!bmp) return;
    downscale(bmp, 1200).then((b) => {
      made = b;
      if (alive) setSmall(b);
      else b.close();
    });
    return () => {
      alive = false;
      made?.close();
    };
  }, [bmp]);

  const pk = Math.min(1, 700 / Math.max(dw, dh));
  const pw = Math.max(1, Math.round(dw * pk));
  const ph = Math.max(1, Math.round(dh * pk));

  useEffect(() => {
    const c = view.current;
    if (!c || !small) return;
    const out = render(small, pw, ph, opts, focus);
    c.width = pw;
    c.height = ph;
    c.getContext('2d')?.drawImage(out, 0, 0);
    release(out);
  }, [small, pw, ph, opts.mode, opts.bg, opts.bgColor, focus]);

  const onDown = (e: PointerEvent) => {
    if (opts.mode !== 'fill' || !small) return;
    e.preventDefault();
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, crop: coverCrop(small.width, small.height, dw, dh, focus.x, focus.y) };
  };
  const onMove = (e: PointerEvent) => {
    const d = drag.current;
    const c = view.current;
    if (!d || !c || !small) return;
    setFocus(dragFocus(e.clientX - d.x, e.clientY - d.y, c.getBoundingClientRect().width, d.crop, small.width, small.height));
    clear();
  };
  const onUp = () => {
    drag.current = null;
  };
  const onKey = (e: KeyboardEvent) => {
    if (opts.mode !== 'fill' || !small) return;
    const s = e.shiftKey ? 0.1 : 0.02;
    const d: Record<string, [number, number]> = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] };
    const v = d[e.key];
    if (!v) return;
    e.preventDefault();
    // Bắt đầu từ tâm vùng cắt hợp lệ để phím luôn có tác dụng ngay
    const cr = coverCrop(small.width, small.height, dw, dh, focus.x, focus.y);
    setFocus({
      x: Math.min(1, Math.max(0, (cr.x + cr.w / 2) / small.width + v[0])),
      y: Math.min(1, Math.max(0, (cr.y + cr.h / 2) / small.height + v[1])),
    });
    clear();
  };

  const make = async () => {
    const f = img.file;
    if (!bmp || !f) return;
    img.setBusy(true);
    img.setError(null);
    let c: HTMLCanvasElement | null = null;
    try {
      c = render(bmp, dw, dh, opts, focus);
      const format = opts.format === 'webp' && !webpOk ? 'jpeg' : opts.format;
      const type = format === 'png' ? 'image/png' : format === 'webp' ? 'image/webp' : 'image/jpeg';
      const blob = await toBlob(c, type, opts.quality);
      setResult({
        blob,
        name: withSuffix(f.file.name || 'image', fmt(L.suffix, { id: preset?.id ?? `${dw}x${dh}` }), format === 'jpeg' ? 'jpg' : format),
        w: dw,
        h: dh,
      });
    } catch (e) {
      img.setError(describeError(e, ui, f.file.name));
    } finally {
      release(c);
      img.setBusy(false);
    }
  };

  if (!bmp) {
    return <ImagePicker locale={locale} toolId={toolId} accept={ACCEPT} busy={img.busy} error={img.error} onFiles={(f) => (clear(), void img.open(f))} />;
  }

  const platforms = [...new Set(PRESETS.map((p) => p.platform))];

  return (
    <div class="space-y-6">
      <div class="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div class="card space-y-2 p-3 sm:p-4">
          <canvas
            ref={view}
            tabIndex={0}
            role="img"
            aria-label={L.preview}
            class={`checker mx-auto block h-auto max-h-[65vh] w-auto max-w-full touch-none rounded-lg select-none ${opts.mode === 'fill' ? 'cursor-grab active:cursor-grabbing' : ''}`}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onKeyDown={onKey}
          />
          <p class="text-muted text-center text-sm">
            {dw} × {dh} px
          </p>
          {opts.mode === 'fill' && <p class="hint">{L.dragHint}</p>}
        </div>
        <div class="card space-y-5 p-4 sm:p-5">
          <div>
            <label for={selId} class="label">
              {L.preset}
            </label>
            <select id={selId} class="field" value={opts.preset} onChange={(e) => set({ preset: e.currentTarget.value })}>
              {platforms.map((pl) => (
                <optgroup key={pl} label={pl}>
                  {PRESETS.filter((p) => p.platform === pl).map((p) => (
                    <option key={p.id} value={p.id}>
                      {`${p.platform} – ${p.name[locale]} (${p.w}×${p.h})`}
                    </option>
                  ))}
                </optgroup>
              ))}
              <option value="custom">{L.custom}</option>
            </select>
            <p class="hint mt-1">{L.note}</p>
          </div>
          {opts.preset === 'custom' && (
            <div class="grid grid-cols-2 gap-3">
              <NumberField label={L.w} value={opts.cw} min={16} max={8000} onCommit={(cw) => set({ cw })} />
              <NumberField label={L.h} value={opts.ch} min={16} max={8000} onCommit={(ch) => set({ ch })} />
            </div>
          )}
          <Seg<'fill' | 'fit'>
            label={L.mode}
            value={opts.mode}
            options={[
              { value: 'fill', label: L.fill },
              { value: 'fit', label: L.fit },
            ]}
            onChange={(mode) => set({ mode })}
          />
          {opts.mode === 'fit' && (
            <div class="flex flex-wrap items-end gap-4">
              <Seg<'blur' | 'color'>
                label={L.bg}
                value={opts.bg}
                options={[
                  { value: 'blur', label: L.blur },
                  { value: 'color', label: L.color },
                ]}
                onChange={(bg) => set({ bg })}
              />
              {opts.bg === 'color' && <ColorInput label={L.bgColor} value={opts.bgColor} onChange={(bgColor) => set({ bgColor })} />}
            </div>
          )}
          <Seg<Opts['format']>
            label={L.format}
            value={opts.format}
            options={[
              { value: 'jpeg', label: 'JPG' },
              { value: 'png', label: 'PNG' },
              { value: 'webp', label: 'WebP', disabled: !webpOk },
            ]}
            onChange={(format) => set({ format })}
          />
          {opts.format !== 'png' && <QualityField locale={locale} value={opts.quality} onChange={(quality) => set({ quality })} />}
        </div>
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn-primary" onClick={make} disabled={img.busy}>
          <Icon name="resize" />
          {img.busy ? ui.processing : fmt(L.make, { w: dw, h: dh })}
        </button>
        <OtherImageButton locale={locale} onClick={() => (clear(), img.reset())} disabled={img.busy} />
      </div>
      <ErrorMessage messages={img.error} />
      <ResultCard locale={locale} result={result} onReset={() => (clear(), img.reset())} />
    </div>
  );
}
