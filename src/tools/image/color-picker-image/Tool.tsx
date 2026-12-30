import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { FileKind } from '@/tools/registry';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { CopyButton } from '@/ui/CopyButton';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t, fmt } from '@/i18n';
import { Seg } from '@/lib/image/controls';
import { readJson, writeJson } from '@/lib/storage';
import { downloadBlob } from '@/lib/download';
import { ctx2d, downscale, makeCanvas, release, toBlob } from '@/lib/image-kit/canvas';
import { hslCss, readableInk, rgbCss, rgbToHex, type RGB } from '@/lib/image-kit/color';
import { ImagePicker, OtherImageButton, useSingleImage } from '@/lib/image-kit/ui';
import { dedupe, medianCut, paletteCss, paletteJson, sampleSize, type Swatch } from './logic';

const ACCEPT: FileKind[] = ['jpeg', 'png', 'webp', 'gif', 'bmp', 'avif', 'heic'];
const MAG = 11; // số điểm ảnh mỗi chiều trong kính lúp
const ZOOM = 10;

const T = {
  vi: {
    canvas:
      'Ảnh để lấy màu. Di chuột hoặc chạm để soi bằng kính lúp, bấm để lấy màu. Bàn phím: mũi tên để di chuyển con trỏ (Shift để đi nhanh), Enter để lấy màu.',
    help: 'Bấm hoặc chạm vào ảnh để lấy màu của đúng điểm ảnh đó. Bàn phím: Tab tới ảnh, phím mũi tên để di chuyển, Enter để lấy màu.',
    picked: 'Màu đã chọn',
    none: 'Chưa chọn màu — hãy bấm vào ảnh.',
    history: 'Màu vừa lấy',
    palette: 'Bảng màu chủ đạo',
    count: 'Số màu',
    copyCss: 'Sao chép CSS',
    copyJson: 'Sao chép JSON',
    copyHex: 'Sao chép mã HEX',
    png: 'Tải ảnh bảng màu (PNG)',
    at: 'tại x {x}, y {y}',
    use: 'Chọn màu {hex}',
    share: '{pct}% ảnh',
  },
  en: {
    canvas:
      'Image to pick colors from. Hover or touch to inspect with the magnifier, click to pick. Keyboard: arrow keys move the cursor (Shift to move faster), Enter picks.',
    help: 'Click or tap the image to pick the exact pixel color. Keyboard: Tab to the image, use arrow keys to move and Enter to pick.',
    picked: 'Picked color',
    none: 'No color picked yet — click the image.',
    history: 'Recent picks',
    palette: 'Dominant palette',
    count: 'Colors',
    copyCss: 'Copy CSS',
    copyJson: 'Copy JSON',
    copyHex: 'Copy HEX list',
    png: 'Download palette image (PNG)',
    at: 'at x {x}, y {y}',
    use: 'Select color {hex}',
    share: '{pct}% of image',
  },
} as const;

interface Pick extends RGB {
  x: number;
  y: number;
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const img = useSingleImage(locale);
  const [small, setSmall] = useState<ImageBitmap | null>(null);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const [focused, setFocused] = useState(false);
  const [pick, setPick] = useState<Pick | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [count, setCount] = useState<number>(() => {
    const v = readJson<number>('color-picker-image:count', 8);
    return [5, 8, 12].includes(v) ? v : 8;
  });
  const [palette, setPalette] = useState<Swatch[]>([]);
  const view = useRef<HTMLCanvasElement>(null);
  const mag = useRef<HTMLCanvasElement>(null);
  const probe = useRef<{ c: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null>(null);
  const bmp = img.bmp;

  useEffect(() => {
    let alive = true;
    let made: ImageBitmap | null = null;
    setSmall(null);
    setPick(null);
    setCursor(null);
    if (!bmp) return;
    downscale(bmp, 1600).then((b) => {
      made = b;
      if (alive) setSmall(b);
      else b.close();
    });
    return () => {
      alive = false;
      made?.close();
    };
  }, [bmp]);

  // Bảng màu: lấy mẫu ảnh thu nhỏ ≤ 200 px
  useEffect(() => {
    if (!bmp) return setPalette([]);
    const s = sampleSize(bmp.width, bmp.height);
    const c = makeCanvas(s.w, s.h);
    try {
      const ctx = ctx2d(c, { willReadFrequently: true });
      ctx.drawImage(bmp, 0, 0, s.w, s.h);
      setPalette(dedupe(medianCut(ctx.getImageData(0, 0, s.w, s.h).data, count)));
    } finally {
      release(c);
    }
  }, [bmp, count]);

  useEffect(() => {
    const c = view.current;
    if (!c || !small) return;
    c.width = small.width;
    c.height = small.height;
    c.getContext('2d')?.drawImage(small, 0, 0);
  }, [small]);

  /** Màu chính xác của điểm ảnh (x, y) trong ảnh gốc (vẽ đúng 1 điểm lên canvas 1×1). */
  const colorAt = (x: number, y: number): RGB => {
    if (!probe.current) {
      const c = makeCanvas(1, 1);
      probe.current = { c, ctx: ctx2d(c, { willReadFrequently: true }) };
    }
    const { ctx } = probe.current;
    ctx.clearRect(0, 0, 1, 1);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(bmp!, x, y, 1, 1, 0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    return { r: d[0]!, g: d[1]!, b: d[2]! };
  };
  useEffect(() => () => release(probe.current?.c), []);

  // Kính lúp
  useEffect(() => {
    const m = mag.current;
    if (!m || !bmp || !cursor) return;
    m.width = MAG * ZOOM;
    m.height = MAG * ZOOM;
    const ctx = m.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, m.width, m.height);
    const h = (MAG - 1) / 2;
    ctx.drawImage(bmp, cursor.x - h, cursor.y - h, MAG, MAG, 0, 0, m.width, m.height);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#000000';
    ctx.strokeRect(h * ZOOM, h * ZOOM, ZOOM, ZOOM);
    ctx.strokeStyle = '#ffffff';
    ctx.strokeRect(h * ZOOM - 2, h * ZOOM - 2, ZOOM + 4, ZOOM + 4);
  }, [bmp, cursor]);

  const toImage = (e: PointerEvent) => {
    const c = view.current!;
    const r = c.getBoundingClientRect();
    const W = bmp!.width;
    const H = bmp!.height;
    return {
      x: Math.min(W - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * W))),
      y: Math.min(H - 1, Math.max(0, Math.floor(((e.clientY - r.top) / r.height) * H))),
    };
  };

  const doPick = (p: { x: number; y: number }) => {
    const c = colorAt(p.x, p.y);
    setPick({ ...c, ...p });
    const hex = rgbToHex(c);
    setHistory((h) => [hex, ...h.filter((x) => x !== hex)].slice(0, 12));
  };

  const onKey = (e: KeyboardEvent) => {
    if (!bmp) return;
    const cur = cursor ?? { x: Math.floor(bmp.width / 2), y: Math.floor(bmp.height / 2) };
    const step = Math.max(1, Math.round(Math.max(bmp.width, bmp.height) / 400)) * (e.shiftKey ? 10 : 1);
    const d: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const v = d[e.key];
    if (v) {
      e.preventDefault();
      setCursor({ x: Math.min(bmp.width - 1, Math.max(0, cur.x + v[0])), y: Math.min(bmp.height - 1, Math.max(0, cur.y + v[1])) });
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setCursor(cur);
      doPick(cur);
    }
  };

  const downloadPalette = async () => {
    if (!palette.length) return;
    const sw = 160;
    const c = makeCanvas(sw * palette.length, 220);
    try {
      const ctx = ctx2d(c);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, c.width, c.height);
      palette.forEach((s, i) => {
        ctx.fillStyle = s.hex;
        ctx.fillRect(i * sw, 0, sw, 170);
        ctx.fillStyle = '#231710';
        ctx.font = `700 22px Nunito, ui-sans-serif, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(s.hex, i * sw + sw / 2, 204);
      });
      downloadBlob(await toBlob(c, 'image/png'), 'bang-mau.png');
    } catch (e) {
      img.setError(describeError(e, ui));
    } finally {
      release(c);
    }
  };

  if (!bmp) {
    return <ImagePicker locale={locale} toolId={toolId} accept={ACCEPT} busy={img.busy} error={img.error} onFiles={(f) => void img.open(f)} />;
  }

  const rgb = pick ? { r: pick.r, g: pick.g, b: pick.b } : null;
  const formats = rgb ? [rgbToHex(rgb), rgbCss(rgb), hslCss(rgb)] : [];
  const magLeft = cursor ? (cursor.x / bmp.width) * 100 : 0;
  const magTop = cursor ? (cursor.y / bmp.height) * 100 : 0;

  return (
    <div class="space-y-6">
      <div class="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div class="card space-y-2 p-3 sm:p-4">
          <div class="relative mx-auto w-fit max-w-full">
            <canvas
              ref={view}
              tabIndex={0}
              role="img"
              aria-label={L.canvas}
              class="block h-auto max-h-[70vh] w-auto max-w-full cursor-crosshair touch-none rounded-lg"
              onPointerMove={(e) => setCursor(toImage(e))}
              onPointerDown={(e) => {
                (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
                setCursor(toImage(e));
              }}
              onPointerUp={(e) => doPick(toImage(e))}
              onPointerLeave={(e) => e.pointerType === 'mouse' && !focused && setCursor(null)}
              onKeyDown={onKey}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
            />
            {cursor && (
              <canvas
                ref={mag}
                aria-hidden="true"
                class="pointer-events-none absolute rounded-full border-4 border-white shadow-lg"
                style={{
                  width: `${MAG * ZOOM}px`,
                  height: `${MAG * ZOOM}px`,
                  left: `${magLeft}%`,
                  top: `${magTop}%`,
                  transform: `translate(${magLeft > 70 ? '-120%' : '20%'}, ${magTop > 60 ? '-120%' : '20%'})`,
                }}
              />
            )}
          </div>
          <p class="hint">{L.help}</p>
        </div>

        <div class="space-y-4">
          <section class="card space-y-3 p-4" aria-live="polite">
            <h2 class="font-semibold">{L.picked}</h2>
            {rgb && pick ? (
              <>
                <div
                  class="flex h-20 items-end rounded-lg p-2 text-sm font-semibold"
                  style={{ backgroundColor: formats[0], color: readableInk(rgb) }}
                >
                  {pick.x >= 0 ? fmt(L.at, { x: pick.x, y: pick.y }) : formats[0]}
                </div>
                <ul class="space-y-2">
                  {formats.map((f) => (
                    <li key={f} class="flex items-center justify-between gap-2">
                      <code class="font-mono text-sm">{f}</code>
                      <CopyButton text={f} locale={locale} class="btn-secondary btn-sm" />
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p class="hint">{L.none}</p>
            )}
            {history.length > 0 && (
              <div>
                <p class="label">{L.history}</p>
                <div class="flex flex-wrap gap-1.5">
                  {history.map((h) => (
                    <CopyButton key={h} text={h} locale={locale} class="btn-ghost btn-sm font-mono" label={h} />
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>

      <section class="card space-y-4 p-4 sm:p-5">
        <div class="flex flex-wrap items-end justify-between gap-3">
          <h2 class="text-lg font-semibold">{L.palette}</h2>
          <Seg<number>
            label={L.count}
            value={count}
            options={[5, 8, 12].map((v) => ({ value: v, label: String(v) }))}
            onChange={(v) => {
              setCount(v);
              writeJson('color-picker-image:count', v);
            }}
          />
        </div>
        <ul class="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          {palette.map((s) => (
            <li key={s.hex}>
              <button
                type="button"
                class="border-line w-full overflow-hidden rounded-lg border text-left"
                aria-label={fmt(L.use, { hex: s.hex })}
                onClick={() => setPick({ r: s.r, g: s.g, b: s.b, x: -1, y: -1 })}
              >
                <span class="block h-14" style={{ backgroundColor: s.hex }} />
                <span class="block px-2 py-1 font-mono text-sm">{s.hex}</span>
                <span class="text-muted block px-2 pb-1 text-xs">{fmt(L.share, { pct: Math.round(s.share * 100) })}</span>
              </button>
            </li>
          ))}
        </ul>
        <div class="flex flex-wrap gap-2">
          <CopyButton text={palette.map((s) => s.hex).join(', ')} locale={locale} label={L.copyHex} />
          <CopyButton text={paletteCss(palette)} locale={locale} label={L.copyCss} />
          <CopyButton text={paletteJson(palette)} locale={locale} label={L.copyJson} />
          <button type="button" class="btn-secondary" onClick={downloadPalette}>
            <Icon name="download" />
            {L.png}
          </button>
        </div>
      </section>
      <ErrorMessage messages={img.error} />
      <OtherImageButton locale={locale} onClick={() => img.reset()} />
    </div>
  );
}
