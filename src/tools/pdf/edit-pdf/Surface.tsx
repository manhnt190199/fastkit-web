/**
 * Mặt vẽ của Sửa PDF: ảnh trang render bằng pdf.js (canvas) + lớp SVG phủ lên trên chứa các đối tượng.
 * viewBox của SVG = kích thước trang hiển thị (point) → toạ độ đối tượng chính là "toạ độ lớp phủ" (logic.ts).
 * Dùng pointer events → chạy được với chuột, bút cảm ứng và ngón tay. Khi đang dùng công cụ vẽ
 * (hoặc đang chọn một đối tượng) mặt vẽ đặt touch-action: none để kéo không làm cuộn trang.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { LIMITS } from '@/config/limits';
import { releaseCanvas, renderPageToCanvas, type PDFDocumentProxy, type PDFPageProxy } from '@/lib/pdf/pdfjs';
import {
  BASELINE,
  HIGHLIGHT_OPACITY,
  LINE_HEIGHT,
  arrowHead,
  bbox,
  flatten,
  moveObj,
  normRect,
  polygonPath,
  resizeBox,
  simplify,
  smoothPath,
  toPts,
  type EditObj,
  type Handle,
  type Pt,
  type TextObj,
  type ToolKind,
} from './logic';

// ───────────────────────────── Đo chữ (để vẽ khung chọn) ─────────────────────────────

const widthCache = new Map<string, number>();
let measureCtx: CanvasRenderingContext2D | null = null;

/** Chiều rộng dòng chữ dài nhất (point) theo font Nunito của trang (đo bằng canvas, cỡ 100px rồi quy đổi). */
export function measureText(o: TextObj): number {
  if (typeof document === 'undefined') return 0;
  measureCtx ??= document.createElement('canvas').getContext('2d');
  if (!measureCtx) return o.text.length * o.size * 0.55;
  let max = 0;
  for (const line of o.text.split('\n')) {
    const key = `${o.bold ? 1 : 0}|${line}`;
    let w = widthCache.get(key);
    if (w == null) {
      measureCtx.font = `${o.bold ? 700 : 400} 100px Nunito, sans-serif`;
      w = measureCtx.measureText(line).width;
      if (widthCache.size > 2000) widthCache.clear();
      widthCache.set(key, w);
    }
    max = Math.max(max, w);
  }
  return (max * o.size) / 100;
}

/** Tải font Nunito (thường + đậm, có dấu tiếng Việt) cho việc đo chữ; xong thì vẽ lại khung chọn. */
export function useFontsReady(): number {
  const [v, setV] = useState(0);
  useEffect(() => {
    const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
    if (!fonts) return;
    let alive = true;
    Promise.all([fonts.load('400 16px Nunito', 'Aa Ăâđêôơư ạ'), fonts.load('700 16px Nunito', 'Aa Ăâđêôơư ạ')])
      .catch(() => undefined)
      .then(() => {
        widthCache.clear();
        if (alive) setV((n) => n + 1);
      });
    return () => {
      alive = false;
    };
  }, []);
  return v;
}

// ───────────────────────────── Vẽ đối tượng (SVG) ─────────────────────────────

/** Hình hiển thị của một đối tượng (dùng cho cả đối tượng thật và bản nháp đang vẽ). */
function Shape({ o, imgUrl, placeholder }: { o: EditObj; imgUrl?: string; placeholder: string }) {
  switch (o.type) {
    case 'text': {
      const empty = !o.text.trim();
      const lines = (empty ? placeholder : o.text).split('\n');
      return (
        <text
          class="font-sans whitespace-pre"
          font-size={o.size}
          font-weight={o.bold ? 700 : 400}
          fill={o.color}
          opacity={empty ? 0.4 : 1}
        >
          {lines.map((l, i) => (
            <tspan key={i} x={o.x} y={o.y + BASELINE * o.size + i * LINE_HEIGHT * o.size}>
              {l || ' '}
            </tspan>
          ))}
        </text>
      );
    }
    case 'image':
      return <image href={imgUrl} x={o.x} y={o.y} width={o.w} height={o.h} preserveAspectRatio="none" />;
    case 'rect':
      return (
        <rect
          x={o.x}
          y={o.y}
          width={o.w}
          height={o.h}
          fill={o.fill ?? 'none'}
          stroke={o.strokeWidth > 0 ? o.stroke : 'none'}
          stroke-width={o.strokeWidth}
        />
      );
    case 'highlight':
      return <rect class="mix-blend-multiply" x={o.x} y={o.y} width={o.w} height={o.h} fill={o.color} fill-opacity={HIGHLIGHT_OPACITY} />;
    case 'line':
    case 'arrow': {
      const head = o.type === 'arrow' ? arrowHead(o.x1, o.y1, o.x2, o.y2, o.width) : null;
      const end = head ? head.base : { x: o.x2, y: o.y2 };
      return (
        <g>
          <line x1={o.x1} y1={o.y1} x2={end.x} y2={end.y} stroke={o.color} stroke-width={o.width} stroke-linecap="round" />
          {head && <path d={polygonPath([head.tip, head.left, head.right])} fill={o.color} />}
        </g>
      );
    }
    case 'pen':
      return (
        <path
          d={smoothPath(toPts(o.pts))}
          fill="none"
          stroke={o.color}
          stroke-width={o.width}
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      );
  }
}

/** Vùng bấm chọn rộng hơn nét thật (nét mảnh vẫn dễ bấm trúng). */
function HitArea({ o, k, textW }: { o: EditObj; k: number; textW: number }) {
  const pad = 12 / k;
  switch (o.type) {
    case 'line':
    case 'arrow':
      return <line x1={o.x1} y1={o.y1} x2={o.x2} y2={o.y2} stroke="transparent" stroke-width={Math.max(o.width, pad * 2)} stroke-linecap="round" />;
    case 'pen':
      return (
        <path
          d={smoothPath(toPts(o.pts))}
          fill="none"
          stroke="transparent"
          stroke-width={Math.max(o.width, pad * 2)}
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      );
    case 'rect':
      if (!o.fill)
        return <rect x={o.x} y={o.y} width={o.w} height={o.h} fill="none" stroke="transparent" stroke-width={Math.max(o.strokeWidth, pad * 2)} />;
      return <rect x={o.x} y={o.y} width={o.w} height={o.h} fill="transparent" />;
    default: {
      const b = bbox(o, textW);
      return <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="transparent" />;
    }
  }
}

// ───────────────────────────── Mặt vẽ ─────────────────────────────

export interface Style {
  textSize: number;
  textColor: string;
  bold: boolean;
  color: string;
  width: number;
  /** Độ dày viền hình chữ nhật (0 = không viền). */
  rectWidth: number;
  fillOn: boolean;
  fill: string;
  hl: string;
}

interface Props {
  doc: PDFDocumentProxy;
  page: number;
  pageLabel: string;
  loadingLabel: string;
  placeholder: string;
  itemLabel: (o: EditObj) => string;
  zoom: number | 'fit';
  tool: ToolKind;
  objects: EditObj[];
  selected: number | null;
  images: readonly ({ url: string } | undefined)[];
  style: Style;
  disabled?: boolean;
  fontsVersion: number;
  onSelect: (id: number | null) => void;
  /** Tạo đối tượng mới (id do component cha cấp). */
  onCreate: (o: EditObj) => void;
  /** Cập nhật tạm khi đang kéo (không ghi lịch sử). */
  onPreview: (objs: EditObj[]) => void;
  /** Kết thúc kéo: ghi `base` vào lịch sử. */
  onCommit: (base: EditObj[], next: EditObj[]) => void;
  /** Kích thước trang hiển thị (point). */
  onPageSize: (s: { w: number; h: number }) => void;
  /** Tỉ lệ hiện tại: px màn hình / point. */
  onScale: (k: number) => void;
  /** Bấm đúp vào khối chữ → sửa nội dung. */
  onEditText: (id: number) => void;
}

type Drag =
  | { kind: 'draw'; start: Pt; obj: EditObj }
  | { kind: 'pen'; pts: Pt[] }
  | { kind: 'tap'; start: Pt; sx: number; sy: number }
  | { kind: 'move'; id: number; start: Pt; base: EditObj[]; orig: EditObj; moved: boolean }
  | { kind: 'resize'; id: number; handle: Handle | 'p1' | 'p2'; start: Pt; base: EditObj[]; orig: EditObj; textW: number; moved: boolean };

/** Số điểm ảnh canvas tối đa khi render trang (đủ nét, không ngốn RAM điện thoại). */
const MAX_RENDER_PIXELS = Math.min(LIMITS.maxImagePixels, 16_000_000);

export function Surface(props: Props) {
  const { doc, page, tool, objects, selected, style, zoom } = props;
  const [proxy, setProxy] = useState<PDFPageProxy | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [avail, setAvail] = useState(0);
  const [ready, setReady] = useState(false);
  const [draft, setDraft] = useState<EditObj | null>(null);
  const measureBox = useRef<HTMLDivElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<Drag | null>(null);
  const objsRef = useRef(objects);
  objsRef.current = objects;

  // Nạp trang
  useEffect(() => {
    let alive = true;
    let pg: PDFPageProxy | null = null;
    setProxy(null);
    setReady(false);
    doc
      .getPage(page + 1)
      .then((p) => {
        pg = p;
        if (!alive) return void p.cleanup();
        const vp = p.getViewport({ scale: 1 });
        const s = { w: vp.width, h: vp.height };
        setSize(s);
        props.onPageSize(s);
        setProxy(p);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
      pg?.cleanup();
    };
  }, [doc, page]);

  // Đo bề rộng khung chứa (chế độ vừa khung)
  useEffect(() => {
    const el = measureBox.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setAvail(el.clientWidth));
    ro.observe(el);
    setAvail(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const dispW = size ? (zoom === 'fit' ? Math.max(120, avail) : size.w * zoom) : 0;
  const k = size ? dispW / size.w : 1;
  const dispH = size ? size.h * k : 0;

  useEffect(() => {
    if (size) props.onScale(k);
  }, [k, size]);

  // Render ảnh trang theo độ phóng (trễ một chút khi đang đổi cỡ liên tục)
  const dpr = typeof devicePixelRatio === 'number' ? Math.min(3, devicePixelRatio) : 1;
  const renderScale = size
    ? Math.max(
        0.25,
        Math.ceil(
          Math.min(k * dpr, 5, Math.sqrt(MAX_RENDER_PIXELS / (size.w * size.h)), LIMITS.maxCanvasSide / Math.max(size.w, size.h)) * 8,
        ) / 8,
      )
    : 0;
  useEffect(() => {
    if (!proxy || !renderScale) return;
    let alive = true;
    const timer = setTimeout(async () => {
      try {
        const canvas = await renderPageToCanvas(proxy, renderScale);
        const box = holder.current;
        if (!alive || !box) return releaseCanvas(canvas);
        canvas.className = 'block h-full w-full';
        canvas.setAttribute('aria-hidden', 'true');
        for (const old of Array.from(box.children)) if (old instanceof HTMLCanvasElement) releaseCanvas(old);
        box.replaceChildren(canvas);
        setReady(true);
      } catch {
        /* trang lỗi → để trống */
      }
    }, 80);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [proxy, renderScale]);

  // Giải phóng canvas khi rời trang/unmount
  useEffect(
    () => () => {
      const box = holder.current;
      if (box) for (const c of Array.from(box.children)) if (c instanceof HTMLCanvasElement) releaseCanvas(c);
    },
    [],
  );

  const pageObjs = objects.filter((o) => o.page === page);
  /** Chiều rộng khối chữ (khối rỗng → theo chữ gợi ý đang hiển thị). */
  const textW = (o: EditObj) => (o.type !== 'text' ? 0 : measureText(o.text.trim() ? o : { ...o, text: props.placeholder }));

  const toPt = (e: PointerEvent): Pt => {
    const r = svg.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * size!.w, y: ((e.clientY - r.top) / r.height) * size!.h };
  };

  const capture = (e: PointerEvent) => {
    try {
      svg.current?.setPointerCapture(e.pointerId);
    } catch {
      /* bỏ qua */
    }
  };

  const onDown = (e: PointerEvent) => {
    if (props.disabled || !size || e.button > 0) return;
    const p = toPt(e);
    if (tool === 'select') {
      props.onSelect(null);
      return;
    }
    e.preventDefault();
    capture(e);
    props.onSelect(null);
    if (tool === 'text') {
      drag.current = { kind: 'tap', start: p, sx: e.clientX, sy: e.clientY };
    } else if (tool === 'pen') {
      drag.current = { kind: 'pen', pts: [p] };
      setDraft({ id: 0, page, type: 'pen', pts: [p.x, p.y], color: style.color, width: style.width });
    } else {
      const obj: EditObj =
        tool === 'rect'
          ? { id: 0, page, type: 'rect', x: p.x, y: p.y, w: 0, h: 0, stroke: style.color, strokeWidth: style.fillOn ? style.rectWidth : Math.max(0.5, style.rectWidth), fill: style.fillOn ? style.fill : null }
          : tool === 'highlight'
            ? { id: 0, page, type: 'highlight', x: p.x, y: p.y, w: 0, h: 0, color: style.hl }
            : { id: 0, page, type: tool, x1: p.x, y1: p.y, x2: p.x, y2: p.y, color: style.color, width: style.width };
      drag.current = { kind: 'draw', start: p, obj };
      setDraft(obj);
    }
  };

  const onMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || !size) return;
    if (d.kind === 'pen') {
      const evs = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [];
      for (const ev of evs.length ? evs : [e]) d.pts.push(toPt(ev));
      setDraft((o) => (o?.type === 'pen' ? { ...o, pts: flatten(d.pts) } : o));
      return;
    }
    const p = toPt(e);
    if (d.kind === 'draw') {
      let next: EditObj;
      if (d.obj.type === 'line' || d.obj.type === 'arrow') {
        let { x, y } = p;
        // Shift: khoá góc theo bội 45°
        if (e.shiftKey) {
          const a = Math.round(Math.atan2(y - d.start.y, x - d.start.x) / (Math.PI / 4)) * (Math.PI / 4);
          const L = Math.hypot(x - d.start.x, y - d.start.y);
          x = d.start.x + Math.cos(a) * L;
          y = d.start.y + Math.sin(a) * L;
        }
        next = { ...d.obj, x2: x, y2: y };
      } else {
        next = { ...d.obj, ...normRect(d.start.x, d.start.y, p.x, p.y) } as EditObj;
      }
      d.obj = next;
      setDraft(next);
      return;
    }
    if (d.kind === 'tap') return;
    const dx = p.x - d.start.x;
    const dy = p.y - d.start.y;
    if (!d.moved && Math.hypot(dx, dy) * k < 3) return;
    d.moved = true;
    let changed: EditObj;
    const o = d.orig;
    if (d.kind === 'move') {
      changed = moveObj(o, dx, dy);
    } else if (o.type === 'line' || o.type === 'arrow') {
      changed = d.handle === 'p1' ? { ...o, x1: o.x1 + dx, y1: o.y1 + dy } : { ...o, x2: o.x2 + dx, y2: o.y2 + dy };
    } else if (o.type === 'text') {
      const f = Math.max((d.textW + dx) / Math.max(1, d.textW), 0.05);
      changed = { ...o, size: Math.round(Math.min(200, Math.max(4, o.size * f)) * 2) / 2 };
    } else if (o.type === 'image' || o.type === 'rect' || o.type === 'highlight') {
      const r = resizeBox(o, d.handle as Handle, dx, dy, o.type === 'image' && !e.shiftKey, 2);
      changed = { ...o, ...r };
    } else {
      return;
    }
    props.onPreview(d.base.map((x) => (x.id === d.id ? changed : x)));
  };

  const finish = (e: PointerEvent, cancelled: boolean) => {
    const d = drag.current;
    drag.current = null;
    if (!d || !size) return;
    if (d.kind === 'draw') {
      setDraft(null);
      if (cancelled) return;
      const o = d.obj;
      const min = 3 / k;
      if (o.type === 'line' || o.type === 'arrow') {
        if (Math.hypot(o.x2 - o.x1, o.y2 - o.y1) >= min * 2) props.onCreate(o);
      } else if (o.type === 'rect' || o.type === 'highlight') {
        if (o.w >= min && o.h >= min) props.onCreate(o);
      }
    } else if (d.kind === 'pen') {
      setDraft(null);
      if (cancelled && d.pts.length < 3) return;
      const pts = simplify(d.pts, Math.max(0.15, 0.6 / k));
      if (pts.length) props.onCreate({ id: 0, page, type: 'pen', pts: flatten(pts), color: style.color, width: style.width });
    } else if (d.kind === 'tap') {
      if (cancelled || Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 8) return;
      const s = style.textSize;
      props.onCreate({
        id: 0,
        page,
        type: 'text',
        x: Math.max(0, Math.min(size.w - s, d.start.x)),
        y: Math.max(0, Math.min(size.h - s, d.start.y - (LINE_HEIGHT * s) / 2)),
        text: '',
        size: s,
        color: style.textColor,
        bold: style.bold,
      });
    } else if (d.moved) {
      // Kể cả khi trình duyệt huỷ (cuộn trang), giữ vị trí người dùng đã thấy
      props.onCommit(d.base, objsRef.current);
    }
  };

  const startObj = (e: PointerEvent, o: EditObj, handle?: Handle | 'p1' | 'p2') => {
    if (props.disabled || tool !== 'select' || e.button > 0) return;
    e.stopPropagation();
    e.preventDefault();
    props.onSelect(o.id);
    capture(e);
    const start = toPt(e);
    const base = objsRef.current;
    drag.current = handle
      ? { kind: 'resize', id: o.id, handle, start, base, orig: o, textW: textW(o), moved: false }
      : { kind: 'move', id: o.id, start, base, orig: o, moved: false };
  };

  const sel = selected != null ? pageObjs.find((o) => o.id === selected) : undefined;
  const handleR = 6 / k;
  const hitR = 16 / k;

  const renderHandles = (o: EditObj) => {
    const pts: { at: Pt; h: Handle | 'p1' | 'p2'; cursor: string }[] = [];
    if (o.type === 'line' || o.type === 'arrow') {
      pts.push({ at: { x: o.x1, y: o.y1 }, h: 'p1', cursor: 'cursor-crosshair' }, { at: { x: o.x2, y: o.y2 }, h: 'p2', cursor: 'cursor-crosshair' });
    } else if (o.type === 'text') {
      const b = bbox(o, textW(o));
      pts.push({ at: { x: b.x + b.w, y: b.y + b.h }, h: 'se', cursor: 'cursor-nwse-resize' });
    } else if (o.type === 'image' || o.type === 'rect' || o.type === 'highlight') {
      pts.push(
        { at: { x: o.x, y: o.y }, h: 'nw', cursor: 'cursor-nwse-resize' },
        { at: { x: o.x + o.w, y: o.y }, h: 'ne', cursor: 'cursor-nesw-resize' },
        { at: { x: o.x, y: o.y + o.h }, h: 'sw', cursor: 'cursor-nesw-resize' },
        { at: { x: o.x + o.w, y: o.y + o.h }, h: 'se', cursor: 'cursor-nwse-resize' },
      );
    }
    return pts.map((p) => (
      <g key={p.h} class={`${p.cursor} touch-none`} onPointerDown={(e) => startObj(e, o, p.h)}>
        <circle cx={p.at.x} cy={p.at.y} r={hitR} fill="transparent" />
        <circle class="fill-white stroke-primary" cx={p.at.x} cy={p.at.y} r={handleR} stroke-width={2} vector-effect="non-scaling-stroke" />
      </g>
    ));
  };

  const surfaceClass =
    tool === 'select'
      ? selected != null
        ? 'touch-none'
        : ''
      : tool === 'text'
        ? 'cursor-text touch-none'
        : 'cursor-crosshair touch-none';

  return (
    <div class="bg-surface-2 max-h-[80vh] overflow-auto rounded-xl p-2 [scrollbar-gutter:stable] sm:p-4">
      <div ref={measureBox} class="w-full">
        {!size ? (
          <div class="text-muted flex aspect-[3/4] w-full items-center justify-center text-sm">{props.loadingLabel}</div>
        ) : (
          <div class="relative mx-auto bg-white shadow-md select-none" style={{ width: `${dispW}px`, height: `${dispH}px` }}>
            <div ref={holder} class="absolute inset-0" role="img" aria-label={props.pageLabel} />
            {!ready && <div class="text-muted absolute inset-0 flex items-center justify-center text-sm">{props.loadingLabel}</div>}
            <svg
              ref={svg}
              class={`absolute inset-0 h-full w-full ${surfaceClass}`}
              viewBox={`0 0 ${size.w} ${size.h}`}
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={(e) => finish(e, false)}
              onPointerCancel={(e) => finish(e, true)}
              onLostPointerCapture={(e) => drag.current && finish(e, true)}
            >
              <rect width={size.w} height={size.h} fill="transparent" />
              {pageObjs.map((o) => {
                return (
                  <g
                    key={o.id}
                    class={tool === 'select' ? 'cursor-move touch-none outline-none' : 'pointer-events-none'}
                    tabIndex={tool === 'select' ? 0 : -1}
                    role="button"
                    aria-label={props.itemLabel(o)}
                    aria-pressed={o.id === selected}
                    onPointerDown={(e) => startObj(e, o)}
                    onFocus={() => tool === 'select' && o.id !== selected && props.onSelect(o.id)}
                    onDblClick={() => o.type === 'text' && props.onEditText(o.id)}
                  >
                    <Shape o={o} imgUrl={o.type === 'image' ? props.images[o.img]?.url : undefined} placeholder={props.placeholder} />
                    <HitArea o={o} k={k} textW={textW(o)} />
                  </g>
                );
              })}
              {draft && (
                <g class="pointer-events-none">
                  <Shape o={draft} placeholder="" />
                </g>
              )}
              {sel && (
                <g>
                  {(() => {
                    const b = bbox(sel, textW(sel));
                    const pad = 3 / k;
                    return (
                      <rect
                        class="stroke-primary pointer-events-none"
                        x={b.x - pad}
                        y={b.y - pad}
                        width={b.w + pad * 2}
                        height={b.h + pad * 2}
                        fill="none"
                        stroke-width={1.5}
                        stroke-dasharray="5 4"
                        vector-effect="non-scaling-stroke"
                      />
                    );
                  })()}
                  {tool === 'select' && renderHandles(sel)}
                </g>
              )}
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}
