/**
 * Khung xem MỘT trang PDF (ảnh render bằng pdf.js) với các phần tử đặt lên trên: chữ ký, khối chữ, ô che.
 * - Kéo để di chuyển, kéo góc dưới-phải để đổi kích thước (giữ tỉ lệ nếu cần).
 * - Bàn phím: Tab tới phần tử, phím mũi tên để dịch (Shift = bước lớn), Delete để xoá.
 * - Bấm vào chỗ trống: `onPlace` (đặt phần tử mới); hoặc kéo trên chỗ trống: `onDrawRect` (vẽ ô chữ nhật).
 * Toạ độ phần tử: tỉ lệ 0..1 của trang KHI HIỂN THỊ, gốc góc trên-trái.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { Locale } from '@/tools/registry';
import { fmt } from '@/i18n';
import { Icon } from '@/ui/Icon';
import { canvasBlob, releaseCanvas, renderPageToCanvas, type PDFDocumentProxy } from '@/lib/pdf/pdfjs';
import { KIT_T } from './strings';
import { rectFromPoints } from './image-logic';

export interface PlacedItem {
  id: number;
  page: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PageImage {
  url: string;
  /** Kích thước trang hiển thị, point. */
  w: number;
  h: number;
}

/** Render trang (0-based) thành ảnh JPEG để làm nền; nhớ đệm theo trang, thu hồi URL khi đổi tài liệu/unmount. */
export function usePageImage(doc: PDFDocumentProxy | null, index: number, cssWidth = 900): PageImage | null {
  const cache = useRef(new Map<number, PageImage>());
  const [img, setImg] = useState<PageImage | null>(null);
  useEffect(() => {
    const c = cache.current;
    return () => {
      for (const v of c.values()) URL.revokeObjectURL(v.url);
      c.clear();
    };
  }, [doc]);
  useEffect(() => {
    if (!doc) return;
    const hit = cache.current.get(index);
    if (hit) {
      setImg(hit);
      return;
    }
    setImg(null);
    let alive = true;
    (async () => {
      const page = await doc.getPage(index + 1);
      try {
        const vp = page.getViewport({ scale: 1 });
        const dpr = Math.min(2, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1);
        const scale = Math.min((cssWidth * dpr) / vp.width, (cssWidth * 1.6 * dpr) / vp.height, 4);
        const canvas = await renderPageToCanvas(page, scale);
        try {
          const blob = await canvasBlob(canvas, 'image/jpeg', 0.85);
          const v = { url: URL.createObjectURL(blob), w: vp.width, h: vp.height };
          cache.current.set(index, v);
          if (alive) setImg(v);
        } finally {
          releaseCanvas(canvas);
        }
      } finally {
        page.cleanup();
      }
    })().catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [doc, index, cssWidth]);
  return img;
}

interface Props<T extends PlacedItem> {
  locale: Locale;
  doc: PDFDocumentProxy;
  pageCount: number;
  page: number;
  onPage: (n: number) => void;
  items: T[];
  onItems: (items: T[]) => void;
  selected: number | null;
  onSelect: (id: number | null) => void;
  renderItem: (item: T, ptToPx: number) => ComponentChildren;
  itemLabel: (item: T) => string;
  onPlace?: (fx: number, fy: number, page: PageImage) => void;
  onDrawRect?: (r: { x: number; y: number; w: number; h: number }) => void;
  resizable?: (item: T) => boolean;
  keepAspect?: (item: T) => boolean;
  /** Phần tử tự co theo nội dung (khối chữ): không đặt width/height. */
  autoSize?: (item: T) => boolean;
  itemClass?: (item: T) => string;
  /** Báo kích thước trang hiện tại (point) cho component cha. */
  onPageSize?: (p: PageImage) => void;
  hint?: string;
  disabled?: boolean;
}

type Drag =
  | { kind: 'move'; id: number; sx: number; sy: number; ox: number; oy: number; moved: boolean }
  | { kind: 'resize'; id: number; sx: number; sy: number; ow: number; oh: number; aspect: boolean }
  | { kind: 'draw' | 'tap'; sx: number; sy: number; fx: number; fy: number };

export function PagePlacer<T extends PlacedItem>(props: Props<T>) {
  const { locale, doc, pageCount, page, onPage, items, onItems, selected, onSelect, renderItem, itemLabel } = props;
  const K = KIT_T[locale];
  const img = usePageImage(doc, page);
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const drag = useRef<Drag | null>(null);
  const [temp, setTemp] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, [img != null]);

  useEffect(() => {
    if (img) props.onPageSize?.(img);
  }, [img]);

  const frac = (e: PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    return { fx: (e.clientX - r.left) / r.width, fy: (e.clientY - r.top) / r.height, r };
  };
  const update = (id: number, patch: Partial<PlacedItem>) =>
    onItems(itemsRef.current.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  const clampPos = (it: T, x: number, y: number) => {
    const auto = props.autoSize?.(it);
    const maxX = auto ? 0.98 : Math.max(0, 1 - it.w);
    const maxY = auto ? 0.98 : Math.max(0, 1 - it.h);
    return { x: Math.min(maxX, Math.max(0, x)), y: Math.min(maxY, Math.max(0, y)) };
  };

  const onBgDown = (e: PointerEvent) => {
    if (props.disabled || e.button > 0) return;
    onSelect(null);
    const { fx, fy } = frac(e);
    if (props.onDrawRect) {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      drag.current = { kind: 'draw', sx: e.clientX, sy: e.clientY, fx, fy };
      setTemp({ x: fx, y: fy, w: 0, h: 0 });
    } else if (props.onPlace) {
      drag.current = { kind: 'tap', sx: e.clientX, sy: e.clientY, fx, fy };
    }
  };
  const onBgMove = (e: PointerEvent) => {
    const d = drag.current;
    if (d?.kind !== 'draw') return;
    const { fx, fy } = frac(e);
    setTemp(rectFromPoints(d.fx, d.fy, fx, fy));
  };
  const onBgUp = (e: PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || !img) return;
    if (d.kind === 'draw') {
      setTemp(null);
      const { fx, fy } = frac(e);
      const r = rectFromPoints(d.fx, d.fy, fx, fy);
      if (r.w > 0.008 && r.h > 0.005) props.onDrawRect?.(r);
    } else if (d.kind === 'tap' && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 8) {
      props.onPlace?.(d.fx, d.fy, img);
    }
  };

  const onItemDown = (e: PointerEvent, it: T, resize: boolean) => {
    if (props.disabled || e.button > 0) return;
    e.stopPropagation();
    onSelect(it.id);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = resize
      ? { kind: 'resize', id: it.id, sx: e.clientX, sy: e.clientY, ow: it.w, oh: it.h, aspect: !!props.keepAspect?.(it) }
      : { kind: 'move', id: it.id, sx: e.clientX, sy: e.clientY, ox: it.x, oy: it.y, moved: false };
  };
  const onItemMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || (d.kind !== 'move' && d.kind !== 'resize')) return;
    const r = box.current!.getBoundingClientRect();
    const dx = (e.clientX - d.sx) / r.width;
    const dy = (e.clientY - d.sy) / r.height;
    const it = itemsRef.current.find((i) => i.id === d.id);
    if (!it) return;
    if (d.kind === 'move') {
      d.moved = true;
      update(d.id, clampPos(it, d.ox + dx, d.oy + dy));
    } else {
      let w = Math.max(0.01, Math.min(1 - it.x, d.ow + dx));
      let h = d.aspect ? (d.oh * w) / d.ow : Math.max(0.005, Math.min(1 - it.y, d.oh + dy));
      if (d.aspect && it.y + h > 1) {
        h = 1 - it.y;
        w = (d.ow * h) / d.oh;
      }
      update(d.id, { w, h });
    }
  };
  const onItemUp = () => {
    drag.current = null;
  };
  const onItemKey = (e: KeyboardEvent, it: T) => {
    if (props.disabled) return;
    const step = e.shiftKey ? 0.05 : 0.005;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const m = moves[e.key];
    if (m) {
      e.preventDefault();
      update(it.id, clampPos(it, it.x + m[0], it.y + m[1]));
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      onItems(itemsRef.current.filter((i) => i.id !== it.id));
      onSelect(null);
    }
  };

  const ptToPx = img && width ? width / img.w : 0;
  const onPageItems = items.filter((i) => i.page === page);

  return (
    <div class="space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-1">
          <button type="button" class="btn-icon" onClick={() => onPage(page - 1)} disabled={page <= 0} aria-label={K.prev}>
            <Icon name="chevron" class="rotate-180" />
          </button>
          <label class="flex items-center gap-2 text-sm">
            <span class="sr-only">{K.goPage}</span>
            <select
              class="field min-h-9 w-auto py-1"
              value={page}
              onChange={(e) => onPage(Number(e.currentTarget.value))}
              aria-label={K.goPage}
            >
              {Array.from({ length: pageCount }, (_, i) => (
                <option key={i} value={i}>
                  {fmt(K.pageNav, { n: i + 1, total: pageCount })}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            class="btn-icon"
            onClick={() => onPage(page + 1)}
            disabled={page >= pageCount - 1}
            aria-label={K.next}
          >
            <Icon name="chevron" />
          </button>
        </div>
        {props.hint && <p class="hint">{props.hint}</p>}
      </div>

      <div class="bg-surface-2 flex justify-center rounded-xl p-2 sm:p-4">
        {!img ? (
          <div class="text-muted flex aspect-[3/4] w-full max-w-xl items-center justify-center text-sm">{K.loadingPage}</div>
        ) : (
          <div ref={box} class="relative w-full max-w-3xl touch-manipulation shadow-md select-none">
            <img src={img.url} alt={fmt(K.pageNav, { n: page + 1, total: pageCount })} class="block w-full bg-white" draggable={false} />
            <div
              class={`absolute inset-0 ${props.onDrawRect ? 'cursor-crosshair touch-none' : props.onPlace ? 'cursor-copy' : ''}`}
              onPointerDown={onBgDown}
              onPointerMove={onBgMove}
              onPointerUp={onBgUp}
              onPointerCancel={() => {
                drag.current = null;
                setTemp(null);
              }}
            >
              {temp && (
                <div
                  class="border-primary bg-primary/20 absolute border-2 border-dashed"
                  style={{ left: `${temp.x * 100}%`, top: `${temp.y * 100}%`, width: `${temp.w * 100}%`, height: `${temp.h * 100}%` }}
                />
              )}
              {onPageItems.map((it) => {
                const sel = it.id === selected;
                const auto = props.autoSize?.(it);
                return (
                  <div
                    key={it.id}
                    role="button"
                    tabIndex={0}
                    aria-label={itemLabel(it)}
                    aria-pressed={sel}
                    class={`absolute cursor-move touch-none outline-offset-2 ${sel ? 'outline-primary outline-2 outline-dashed' : 'hover:outline-primary/60 hover:outline-1 hover:outline-dashed'} ${props.itemClass?.(it) ?? ''}`}
                    style={{
                      left: `${it.x * 100}%`,
                      top: `${it.y * 100}%`,
                      ...(auto ? {} : { width: `${it.w * 100}%`, height: `${it.h * 100}%` }),
                    }}
                    onPointerDown={(e) => onItemDown(e, it, false)}
                    onPointerMove={onItemMove}
                    onPointerUp={onItemUp}
                    onPointerCancel={onItemUp}
                    onKeyDown={(e) => onItemKey(e, it)}
                    onFocus={() => onSelect(it.id)}
                  >
                    {renderItem(it, ptToPx)}
                    {sel && props.resizable?.(it) && (
                      <span
                        class="bg-primary absolute -right-2 -bottom-2 h-5 w-5 cursor-nwse-resize rounded-full border-2 border-white shadow"
                        aria-hidden="true"
                        onPointerDown={(e) => onItemDown(e, it, true)}
                        onPointerMove={onItemMove}
                        onPointerUp={onItemUp}
                        onPointerCancel={onItemUp}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
