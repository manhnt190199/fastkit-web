import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { FileKind } from '@/tools/registry';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t, fmt } from '@/i18n';
import { EXT_FOR } from '@/lib/image/decode';
import { QualityField, Seg, useStoredOptions, useWebpSupport } from '@/lib/image/controls';
import { withSuffix } from '@/lib/security/filename';
import { ctx2d, downscale, makeCanvas, release, resolveType, toBlob, type OutFmt } from '@/lib/image-kit/canvas';
import { ImagePicker, OtherImageButton, RangeField, ResultCard, useBlobResult, useSingleImage } from '@/lib/image-kit/ui';
import { applyEffect, clampRegion, rectFromDrag, scaleRect, type Mode, type Region } from './logic';

const ACCEPT: FileKind[] = ['jpeg', 'png', 'webp', 'gif', 'bmp', 'avif', 'heic'];

const T = {
  vi: {
    canvas:
      'Ảnh đang chỉnh. Kéo trên ảnh để vẽ vùng che. Khi đã chọn một vùng: mũi tên để di chuyển, Shift + mũi tên để đổi kích thước, Delete để xoá.',
    help: 'Kéo chuột (hoặc ngón tay) trên ảnh để vẽ khung che. Kéo khung để di chuyển, kéo góc dưới phải để đổi cỡ. Bàn phím: Tab tới ảnh, mũi tên để di chuyển, Shift + mũi tên để đổi cỡ, Delete để xoá.',
    mode: 'Kiểu che cho vùng mới / vùng đang chọn',
    blur: 'Làm mờ',
    pixelate: 'Khảm (pixel)',
    black: 'Tô đen',
    strength: 'Độ mạnh',
    regions: 'Các vùng che ({n})',
    region: 'Vùng {n}',
    empty: 'Chưa có vùng nào — hãy kéo trên ảnh.',
    remove: 'Xoá vùng',
    clearAll: 'Xoá hết vùng',
    format: 'Định dạng đầu ra',
    keep: 'Giữ nguyên',
    save: 'Lưu ảnh đã che',
    suffix: '-da-che',
    flatten:
      'Ảnh tải về được vẽ lại hoàn toàn: phần bị che được thay bằng điểm ảnh mới, không còn lớp nào để gỡ ra, và mọi metadata (EXIF, GPS) cũng bị loại bỏ. Với chữ số quan trọng (CCCD, số tài khoản), “Tô đen” là chắc chắn nhất.',
  },
  en: {
    canvas:
      'Image being edited. Drag on the image to draw a region. With a region selected: arrow keys move it, Shift + arrows resize, Delete removes it.',
    help: 'Drag on the image with your mouse or finger to draw a box. Drag a box to move it, drag its bottom-right corner to resize. Keyboard: Tab to the image, arrows move, Shift + arrows resize, Delete removes.',
    mode: 'Effect for new / selected region',
    blur: 'Blur',
    pixelate: 'Pixelate',
    black: 'Black out',
    strength: 'Strength',
    regions: 'Regions ({n})',
    region: 'Region {n}',
    empty: 'No regions yet — drag on the image.',
    remove: 'Delete region',
    clearAll: 'Delete all regions',
    format: 'Output format',
    keep: 'Same as input',
    save: 'Save redacted image',
    suffix: '-redacted',
    flatten:
      'The download is fully redrawn: hidden areas are replaced by new pixels, there are no layers to peel off, and all metadata (EXIF, GPS) is dropped too. For critical numbers (ID cards, account numbers), “Black out” is the safest choice.',
  },
} as const;

interface Opts {
  mode: Mode;
  strength: number;
  format: OutFmt;
  quality: number;
}
const sanitize = (v: unknown): Opts => {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<Opts>;
  const s = Number(o.strength);
  return {
    mode: o.mode === 'pixelate' || o.mode === 'black' ? o.mode : 'blur',
    strength: Number.isFinite(s) ? Math.max(1, Math.min(10, Math.round(s))) : 5,
    format: (['keep', 'png', 'jpeg', 'webp'] as const).includes(o.format as OutFmt) ? (o.format as OutFmt) : 'keep',
    quality: typeof o.quality === 'number' && o.quality >= 0.1 && o.quality <= 1 ? o.quality : 0.92,
  };
};

let seq = 0;

/** Áp các vùng che lên ctx đang chứa ảnh (toạ độ vùng nhân với k). */
function paintRegions(ctx: CanvasRenderingContext2D, regions: Region[], k: number, strength: number) {
  for (const r of regions) {
    const s = scaleRect(r, k);
    const w = Math.min(s.w, ctx.canvas.width - s.x);
    const h = Math.min(s.h, ctx.canvas.height - s.y);
    if (w < 1 || h < 1) continue;
    const d = ctx.getImageData(s.x, s.y, w, h);
    applyEffect(d.data, w, h, r.mode, strength);
    ctx.putImageData(d, s.x, s.y);
  }
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const webpOk = useWebpSupport() !== false;
  const img = useSingleImage(locale);
  const { result, set: setResult, clear } = useBlobResult();
  const [opts, set] = useStoredOptions('blur-region:opts', sanitize);
  const [regions, setRegions] = useState<Region[]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [draft, setDraft] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [small, setSmall] = useState<ImageBitmap | null>(null);
  const view = useRef<HTMLCanvasElement>(null);
  const drag = useRef<
    | { kind: 'new'; x: number; y: number }
    | { kind: 'move' | 'resize'; id: number; x: number; y: number; start: Region }
    | null
  >(null);
  const bmp = img.bmp;
  const W = bmp?.width ?? 1;
  const H = bmp?.height ?? 1;

  useEffect(() => {
    let alive = true;
    let made: ImageBitmap | null = null;
    setSmall(null);
    setRegions([]);
    setSel(null);
    if (!bmp) return;
    downscale(bmp, 1400).then((b) => {
      made = b;
      if (alive) setSmall(b);
      else b.close();
    });
    return () => {
      alive = false;
      made?.close();
    };
  }, [bmp]);

  const k = small ? small.width / W : 1;

  useEffect(() => {
    const c = view.current;
    if (!c || !small) return;
    c.width = small.width;
    c.height = small.height;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.drawImage(small, 0, 0);
    paintRegions(ctx, regions, k, opts.strength);
    const lw = Math.max(1.5, c.width / 500);
    for (const r of regions) {
      const s = scaleRect(r, k);
      ctx.lineWidth = lw * (r.id === sel ? 2 : 1);
      ctx.strokeStyle = r.id === sel ? '#c2410c' : 'rgba(255,255,255,0.9)';
      ctx.setLineDash(r.id === sel ? [] : [lw * 4, lw * 3]);
      ctx.strokeRect(s.x, s.y, s.w, s.h);
      if (r.id === sel) {
        const hs = lw * 6;
        ctx.fillStyle = '#c2410c';
        ctx.fillRect(s.x + s.w - hs, s.y + s.h - hs, hs * 2, hs * 2);
      }
    }
    if (draft) {
      const s = scaleRect(draft, k);
      ctx.setLineDash([lw * 4, lw * 3]);
      ctx.strokeStyle = '#c2410c';
      ctx.lineWidth = lw * 2;
      ctx.strokeRect(s.x, s.y, s.w, s.h);
    }
    ctx.setLineDash([]);
  }, [small, regions, sel, draft, opts.strength]);

  const toImage = (e: PointerEvent) => {
    const c = view.current!;
    const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H, perPx: W / r.width };
  };

  const changeRegions = (fn: (list: Region[]) => Region[]) => {
    setRegions(fn);
    clear();
  };

  const onDown = (e: PointerEvent) => {
    if (!view.current) return;
    e.preventDefault();
    view.current.setPointerCapture?.(e.pointerId);
    const p = toImage(e);
    const grab = 14 * p.perPx;
    // Góc dưới phải của vùng đang chọn → đổi cỡ
    const cur = regions.find((r) => r.id === sel);
    if (cur && Math.abs(p.x - (cur.x + cur.w)) < grab && Math.abs(p.y - (cur.y + cur.h)) < grab) {
      drag.current = { kind: 'resize', id: cur.id, x: p.x, y: p.y, start: cur };
      return;
    }
    for (let i = regions.length - 1; i >= 0; i--) {
      const r = regions[i]!;
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) {
        setSel(r.id);
        drag.current = { kind: 'move', id: r.id, x: p.x, y: p.y, start: r };
        return;
      }
    }
    setSel(null);
    drag.current = { kind: 'new', x: p.x, y: p.y };
  };
  const onMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const p = toImage(e);
    if (d.kind === 'new') setDraft(rectFromDrag(d.x, d.y, p.x, p.y, W, H));
    else {
      const dx = p.x - d.x;
      const dy = p.y - d.y;
      const next =
        d.kind === 'move'
          ? clampRegion({ ...d.start, x: d.start.x + dx, y: d.start.y + dy }, W, H)
          : clampRegion({ ...d.start, w: Math.min(W - d.start.x, d.start.w + dx), h: Math.min(H - d.start.y, d.start.h + dy) }, W, H);
      changeRegions((list) => list.map((r) => (r.id === d.id ? next : r)));
    }
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (d?.kind === 'new' && draft) {
      setDraft(null);
      const minPx = Math.max(4, W / 200);
      if (draft.w >= minPx && draft.h >= minPx) {
        const r: Region = { ...clampRegion(draft, W, H), id: ++seq, mode: opts.mode };
        changeRegions((list) => [...list, r]);
        setSel(r.id);
      }
    } else setDraft(null);
  };
  const onKey = (e: KeyboardEvent) => {
    const cur = regions.find((r) => r.id === sel);
    if (!cur) return;
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      changeRegions((list) => list.filter((r) => r.id !== cur.id));
      setSel(null);
      return;
    }
    const step = Math.max(1, Math.round(Math.max(W, H) / 200));
    const d: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const v = d[e.key];
    if (!v) return;
    e.preventDefault();
    const next = e.shiftKey
      ? clampRegion({ ...cur, w: Math.min(W - cur.x, cur.w + v[0]), h: Math.min(H - cur.y, cur.h + v[1]) }, W, H)
      : clampRegion({ ...cur, x: cur.x + v[0], y: cur.y + v[1] }, W, H);
    changeRegions((list) => list.map((r) => (r.id === cur.id ? next : r)));
  };

  const save = async () => {
    const f = img.file;
    if (!bmp || !f || !regions.length) return;
    img.setBusy(true);
    img.setError(null);
    const c = makeCanvas(W, H);
    try {
      const type = resolveType(opts.format, f.kind, webpOk);
      const ctx = ctx2d(c, { willReadFrequently: true });
      if (type === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, W, H);
      }
      ctx.drawImage(bmp, 0, 0);
      paintRegions(ctx, regions, 1, opts.strength);
      const blob = await toBlob(c, type, opts.quality);
      setResult({ blob, name: withSuffix(f.file.name || 'image', L.suffix, EXT_FOR[type]), w: W, h: H });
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

  const current = regions.find((r) => r.id === sel);
  const modeLabel: Record<Mode, string> = { blur: L.blur, pixelate: L.pixelate, black: L.black };

  return (
    <div class="space-y-6">
      <div class="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div class="card space-y-2 p-3 sm:p-4">
          <canvas
            ref={view}
            tabIndex={0}
            role="img"
            aria-label={L.canvas}
            class="mx-auto block h-auto max-h-[70vh] w-auto max-w-full cursor-crosshair touch-none rounded-lg select-none"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onKeyDown={onKey}
          />
          <p class="hint">{L.help}</p>
        </div>
        <div class="card space-y-5 p-4 sm:p-5">
          <Seg<Mode>
            label={L.mode}
            value={current?.mode ?? opts.mode}
            options={[
              { value: 'blur', label: L.blur },
              { value: 'pixelate', label: L.pixelate },
              { value: 'black', label: L.black },
            ]}
            onChange={(mode) => {
              set({ mode });
              if (current) changeRegions((list) => list.map((r) => (r.id === current.id ? { ...r, mode } : r)));
            }}
          />
          <RangeField label={L.strength} value={opts.strength} min={1} max={10} onChange={(strength) => (set({ strength }), clear())} />
          <div>
            <p class="label">{fmt(L.regions, { n: regions.length })}</p>
            {regions.length === 0 ? (
              <p class="hint">{L.empty}</p>
            ) : (
              <ul class="space-y-1">
                {regions.map((r, i) => (
                  <li key={r.id} class="flex items-center gap-2">
                    <button
                      type="button"
                      class={`${r.id === sel ? 'btn-primary' : 'btn-secondary'} btn-sm flex-1 justify-start`}
                      aria-pressed={r.id === sel}
                      onClick={() => {
                        setSel(r.id);
                        view.current?.focus();
                      }}
                    >
                      {fmt(L.region, { n: i + 1 })} · {modeLabel[r.mode]} · {r.w}×{r.h}
                    </button>
                    <button
                      type="button"
                      class="btn-icon"
                      aria-label={`${L.remove} ${i + 1}`}
                      onClick={() => {
                        changeRegions((list) => list.filter((x) => x.id !== r.id));
                        if (sel === r.id) setSel(null);
                      }}
                    >
                      <Icon name="x" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {regions.length > 1 && (
              <button type="button" class="btn-ghost btn-sm mt-2" onClick={() => (changeRegions(() => []), setSel(null))}>
                <Icon name="trash" size={16} />
                {L.clearAll}
              </button>
            )}
          </div>
        </div>
      </div>

      <div class="card space-y-5 p-4 sm:p-5">
        <Seg<OutFmt>
          label={L.format}
          value={opts.format}
          options={[
            { value: 'keep', label: L.keep },
            { value: 'jpeg', label: 'JPG' },
            { value: 'png', label: 'PNG' },
            { value: 'webp', label: 'WebP', disabled: !webpOk },
          ]}
          onChange={(format) => (set({ format }), clear())}
        />
        {opts.format !== 'png' && <QualityField locale={locale} value={opts.quality} onChange={(quality) => set({ quality })} />}
        <p class="alert-info">{L.flatten}</p>
      </div>

      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn-primary" onClick={save} disabled={img.busy || !regions.length}>
          <Icon name="download" />
          {img.busy ? ui.processing : L.save}
        </button>
        <OtherImageButton locale={locale} onClick={() => (clear(), img.reset())} disabled={img.busy} />
      </div>
      <ErrorMessage messages={img.error} />
      <ResultCard locale={locale} result={result} onReset={() => (clear(), img.reset())} />
    </div>
  );
}
