import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { FileKind } from '@/tools/registry';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t, fmt } from '@/i18n';
import { EXT_FOR } from '@/lib/image/decode';
import { QualityField, Seg, useId, useStoredOptions, useWebpSupport } from '@/lib/image/controls';
import { withSuffix } from '@/lib/security/filename';
import {
  ctx2d,
  downscale,
  ensureFonts,
  FONT_STACK,
  makeCanvas,
  release,
  resolveType,
  toBlob,
  type OutFmt,
} from '@/lib/image-kit/canvas';
import {
  CheckField,
  ColorInput,
  ImagePicker,
  OtherImageButton,
  RangeField,
  ResultCard,
  useBlobResult,
  useSingleImage,
} from '@/lib/image-kit/ui';
import { fontPx, hitTest, layoutBlock, moveBox, newBox, splitLines, type Align, type TextBox } from './logic';

const ACCEPT: FileKind[] = ['jpeg', 'png', 'webp', 'gif', 'bmp', 'avif'];

const T = {
  vi: {
    sample: 'Chữ của bạn',
    add: 'Thêm chữ',
    boxes: 'Các ô chữ',
    box: 'Ô chữ {n}',
    empty: '(trống)',
    remove: 'Xoá ô chữ này',
    text: 'Nội dung (Enter để xuống dòng)',
    size: 'Cỡ chữ',
    bold: 'Chữ đậm',
    color: 'Màu chữ',
    align: 'Căn lề',
    left: 'Trái',
    center: 'Giữa',
    right: 'Phải',
    outline: 'Viền chữ',
    outlineColor: 'Màu viền',
    outlineWidth: 'Độ dày viền',
    shadow: 'Đổ bóng',
    canvas:
      'Ảnh đang chỉnh. Kéo chữ để di chuyển. Khi đã chọn một ô chữ: phím mũi tên để dịch chuyển (giữ Shift để đi nhanh), Delete để xoá.',
    help: 'Kéo chữ trên ảnh để đặt vị trí. Bấm vào chữ để chọn và sửa. Bàn phím: Tab tới ảnh, dùng phím mũi tên để dịch chuyển ô đang chọn.',
    format: 'Định dạng đầu ra',
    keep: 'Giữ nguyên',
    save: 'Lưu ảnh',
    suffix: '-chu',
    selected: 'Đang chọn: {name}',
  },
  en: {
    sample: 'Your text',
    add: 'Add text',
    boxes: 'Text boxes',
    box: 'Text {n}',
    empty: '(empty)',
    remove: 'Delete this text',
    text: 'Text (Enter for a new line)',
    size: 'Font size',
    bold: 'Bold',
    color: 'Text color',
    align: 'Alignment',
    left: 'Left',
    center: 'Center',
    right: 'Right',
    outline: 'Outline',
    outlineColor: 'Outline color',
    outlineWidth: 'Outline width',
    shadow: 'Drop shadow',
    canvas:
      'Image being edited. Drag text to move it. With a text box selected: arrow keys move it (hold Shift to move faster), Delete removes it.',
    help: 'Drag text on the image to position it. Click text to select and edit it. Keyboard: Tab to the image and use the arrow keys to move the selected box.',
    format: 'Output format',
    keep: 'Same as input',
    save: 'Save image',
    suffix: '-text',
    selected: 'Selected: {name}',
  },
} as const;

type Rect = { x: number; y: number; w: number; h: number };

/** Vẽ các ô chữ lên ctx (ảnh W×H). Trả khung bao từng ô (để chọn bằng chuột). */
function drawBoxes(ctx: CanvasRenderingContext2D, W: number, H: number, boxes: TextBox[], selected?: number | null) {
  const rects: { id: number; rect: Rect }[] = [];
  for (const b of boxes) {
    const fs = fontPx(b.size, W, H);
    ctx.font = `${b.bold ? 700 : 400} ${fs}px ${FONT_STACK}`;
    const lines = splitLines(b.text);
    const widths = lines.map((l) => ctx.measureText(l).width);
    const lay = layoutBlock(widths, fs, b.align, b.x * W, b.y * H);
    ctx.textAlign = b.align;
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    if (b.shadow) {
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = fs * 0.15;
      ctx.shadowOffsetX = fs * 0.05;
      ctx.shadowOffsetY = fs * 0.05;
    }
    if (b.outline) {
      ctx.strokeStyle = b.outlineColor;
      ctx.lineWidth = (fs * b.outlineWidth * 2) / 100;
      lines.forEach((l, i) => ctx.strokeText(l, lay.lines[i]!.x, lay.lines[i]!.y));
      ctx.shadowColor = 'transparent';
    }
    ctx.fillStyle = b.color;
    lines.forEach((l, i) => ctx.fillText(l, lay.lines[i]!.x, lay.lines[i]!.y));
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    const pad = b.outline ? (fs * b.outlineWidth) / 100 : 0;
    const rect = { x: lay.x - pad, y: lay.y - pad, w: lay.w + 2 * pad, h: lay.h + 2 * pad };
    rects.push({ id: b.id, rect });
    if (selected === b.id) {
      const lw = Math.max(1, Math.min(W, H) / 300);
      ctx.save();
      ctx.lineWidth = lw * 2;
      ctx.strokeStyle = '#ffffff';
      ctx.strokeRect(rect.x - lw * 3, rect.y - lw * 3, rect.w + lw * 6, rect.h + lw * 6);
      ctx.setLineDash([lw * 6, lw * 4]);
      ctx.strokeStyle = '#c2410c';
      ctx.strokeRect(rect.x - lw * 3, rect.y - lw * 3, rect.w + lw * 6, rect.h + lw * 6);
      ctx.restore();
    }
  }
  return rects;
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const webpOk = useWebpSupport() !== false;
  const img = useSingleImage(locale);
  const { result, set: setResult, clear } = useBlobResult();
  const [out, setOut] = useStoredOptions('add-text-to-image:out', (v) => {
    const o = (v && typeof v === 'object' ? v : {}) as { format?: OutFmt; quality?: number };
    return {
      format: (['keep', 'png', 'jpeg', 'webp'] as const).includes(o.format as OutFmt) ? (o.format as OutFmt) : 'keep',
      quality: typeof o.quality === 'number' && o.quality >= 0.1 && o.quality <= 1 ? o.quality : 0.92,
    };
  });
  const [boxes, setBoxes] = useState<TextBox[]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [small, setSmall] = useState<ImageBitmap | null>(null);
  const [fontTick, setFontTick] = useState(0);
  const view = useRef<HTMLCanvasElement>(null);
  const rects = useRef<{ id: number; rect: Rect }[]>([]);
  const drag = useRef<{ id: number; x: number; y: number; start: TextBox } | null>(null);
  const textId = useId('txt');

  const current = boxes.find((b) => b.id === sel) ?? null;

  useEffect(() => {
    let alive = true;
    let made: ImageBitmap | null = null;
    setSmall(null);
    if (!img.bmp) return;
    downscale(img.bmp, 1400).then((b) => {
      made = b;
      if (alive) setSmall(b);
      else b.close();
    });
    return () => {
      alive = false;
      made?.close();
    };
  }, [img.bmp]);

  // Tải font (kể cả phần chữ có dấu) rồi vẽ lại
  const allText = boxes.map((b) => b.text).join(' ');
  useEffect(() => {
    let alive = true;
    ensureFonts(`${allText} AaĂăÂâĐđ`).then(() => alive && setFontTick((n) => n + 1));
    return () => {
      alive = false;
    };
  }, [allText]);

  useEffect(() => {
    const c = view.current;
    if (!c || !small) return;
    c.width = small.width;
    c.height = small.height;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(small, 0, 0);
    rects.current = drawBoxes(ctx, c.width, c.height, boxes, sel);
  }, [small, boxes, sel, fontTick]);

  const update = (id: number, patch: Partial<TextBox>) => {
    setBoxes((list) => list.map((b) => (b.id === id ? { ...b, ...patch } : b)));
    clear();
  };
  const add = () => {
    const n = boxes.length;
    const b = newBox(L.sample, { y: Math.min(0.85, 0.5 + (n % 4) * 0.12), ...(current ? { color: current.color, bold: current.bold } : {}) });
    setBoxes([...boxes, b]);
    setSel(b.id);
    clear();
  };
  const removeBox = (id: number) => {
    setBoxes((list) => list.filter((b) => b.id !== id));
    setSel(null);
    clear();
  };

  const toCanvas = (e: PointerEvent) => {
    const c = view.current!;
    const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * c.width) / r.width, y: ((e.clientY - r.top) * c.height) / r.height };
  };
  const onDown = (e: PointerEvent) => {
    const c = view.current;
    if (!c) return;
    const p = toCanvas(e);
    const id = hitTest(rects.current, p.x, p.y, Math.min(c.width, c.height) / 60);
    setSel(id);
    if (id == null) return;
    const b = boxes.find((x) => x.id === id);
    if (!b) return;
    e.preventDefault();
    c.setPointerCapture?.(e.pointerId);
    drag.current = { id, x: p.x, y: p.y, start: b };
  };
  const onMove = (e: PointerEvent) => {
    const d = drag.current;
    const c = view.current;
    if (!d || !c) return;
    const p = toCanvas(e);
    const moved = moveBox(d.start, (p.x - d.x) / c.width, (p.y - d.y) / c.height);
    update(d.id, { x: moved.x, y: moved.y });
  };
  const onUp = () => {
    drag.current = null;
  };
  const onKey = (e: KeyboardEvent) => {
    if (!current) return;
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      removeBox(current.id);
      return;
    }
    const s = e.shiftKey ? 0.05 : 0.005;
    const d: Record<string, [number, number]> = {
      ArrowLeft: [-s, 0],
      ArrowRight: [s, 0],
      ArrowUp: [0, -s],
      ArrowDown: [0, s],
    };
    const v = d[e.key];
    if (!v) return;
    e.preventDefault();
    const m = moveBox(current, v[0], v[1]);
    update(current.id, { x: m.x, y: m.y });
  };

  const save = async () => {
    const bmp = img.bmp;
    const f = img.file;
    if (!bmp || !f) return;
    img.setBusy(true);
    img.setError(null);
    try {
      await ensureFonts(`${allText} AaĂăÂâĐđ`);
      const type = resolveType(out.format, f.kind, webpOk);
      const c = makeCanvas(bmp.width, bmp.height);
      try {
        const ctx = ctx2d(c);
        if (type === 'image/jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, c.width, c.height);
        }
        ctx.drawImage(bmp, 0, 0);
        drawBoxes(ctx, c.width, c.height, boxes, null);
        const blob = await toBlob(c, type, out.quality);
        setResult({ blob, name: withSuffix(f.file.name || 'image', L.suffix, EXT_FOR[type]), w: c.width, h: c.height });
      } finally {
        release(c);
      }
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
          const b = newBox(L.sample, { y: 0.8 });
          setBoxes([b]);
          setSel(b.id);
          clear();
          void img.open(f);
        }}
      />
    );
  }

  const name = (b: TextBox, i: number) => `${fmt(L.box, { n: i + 1 })}: ${b.text.split('\n')[0]?.slice(0, 24) || L.empty}`;

  return (
    <div class="space-y-6">
      <div class="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div class="card space-y-2 p-3 sm:p-4 lg:sticky lg:top-4 lg:self-start">
          <canvas
            ref={view}
            tabIndex={0}
            role="img"
            aria-label={`${L.canvas}${current ? ` ${fmt(L.selected, { name: name(current, boxes.indexOf(current)) })}` : ''}`}
            class="checker mx-auto block h-auto max-h-[70vh] w-auto max-w-full cursor-move touch-none rounded-lg select-none"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onKeyDown={onKey}
          />
          <p class="hint">{L.help}</p>
        </div>

        <div class="card space-y-4 p-4 sm:p-5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <p class="label mb-0">{L.boxes}</p>
            <button type="button" class="btn-secondary btn-sm" onClick={add}>
              <Icon name="plus" size={16} />
              {L.add}
            </button>
          </div>
          <div class="flex flex-wrap gap-2">
            {boxes.map((b, i) => (
              <button
                key={b.id}
                type="button"
                class={b.id === sel ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'}
                aria-pressed={b.id === sel}
                onClick={() => setSel(b.id)}
              >
                <span class="max-w-40 truncate">{name(b, i)}</span>
              </button>
            ))}
          </div>
          {current && (
            <div class="space-y-4 border-t border-line pt-4">
              <div>
                <label for={textId} class="label">
                  {L.text}
                </label>
                <textarea
                  id={textId}
                  class="field min-h-20 font-sans text-base"
                  rows={2}
                  maxLength={500}
                  value={current.text}
                  onInput={(e) => update(current.id, { text: e.currentTarget.value })}
                />
              </div>
              <RangeField label={L.size} value={current.size} min={1} max={40} step={0.5} unit="%" onChange={(size) => update(current.id, { size })} />
              <div class="flex flex-wrap items-end gap-x-6 gap-y-2">
                <ColorInput label={L.color} value={current.color} onChange={(color) => update(current.id, { color })} />
                <CheckField label={L.bold} checked={current.bold} onChange={(bold) => update(current.id, { bold })} />
                <CheckField label={L.shadow} checked={current.shadow} onChange={(shadow) => update(current.id, { shadow })} />
              </div>
              <Seg<Align>
                label={L.align}
                value={current.align}
                options={[
                  { value: 'left', label: L.left },
                  { value: 'center', label: L.center },
                  { value: 'right', label: L.right },
                ]}
                onChange={(align) => update(current.id, { align })}
              />
              <CheckField label={L.outline} checked={current.outline} onChange={(outline) => update(current.id, { outline })} />
              {current.outline && (
                <div class="grid gap-4 sm:grid-cols-[auto_1fr] sm:items-end">
                  <ColorInput label={L.outlineColor} value={current.outlineColor} onChange={(outlineColor) => update(current.id, { outlineColor })} />
                  <RangeField label={L.outlineWidth} value={current.outlineWidth} min={2} max={30} unit="%" onChange={(outlineWidth) => update(current.id, { outlineWidth })} />
                </div>
              )}
              <button type="button" class="btn-ghost btn-sm text-error" onClick={() => removeBox(current.id)}>
                <Icon name="trash" size={16} />
                {L.remove}
              </button>
            </div>
          )}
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
        {out.format !== 'png' && <QualityField locale={locale} value={out.quality} onChange={(quality) => setOut({ quality })} />}
      </div>

      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn-primary" onClick={save} disabled={img.busy || !boxes.length}>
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
