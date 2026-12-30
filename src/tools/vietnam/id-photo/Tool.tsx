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
import { downloadBlob } from '@/lib/download';
import { canvasToBlob, createCanvas, decodeImage, get2d } from '@/lib/image/decode';
import { setJpegDpi } from '@/lib/image/exif';
import { Seg, useId } from '@/lib/image/controls';
import {
  aspectOf,
  clampView,
  coversFrame,
  DPI,
  drawParams,
  guideFor,
  initialView,
  isSizeId,
  layoutSheet,
  mmToPt,
  panView,
  photoPx,
  ROT_MAX,
  SHEET_10x15,
  SHEET_A4,
  SIZE_ORDER,
  SIZES,
  zoomView,
  type PhotoSize,
  type SizeId,
  type View,
} from './logic';

const ACCEPT: FileKind[] = ['jpeg', 'png', 'webp', 'heic'];
/** Ảnh làm việc: thu nhỏ cạnh dài về tối đa ngần này px (đủ nét cho ảnh 4×6 khi zoom ~3×, nhẹ cho điện thoại). */
const WORK_MAX = 2400;

const T = {
  vi: {
    size: 'Cỡ ảnh',
    labels: {
      '3x4': '3×4 cm',
      '4x6': '4×6 cm',
      '2x3': '2×3 cm',
      '35x45': '3,5×4,5 cm',
      '2x2in': '5×5 cm (2×2 inch)',
    } as Record<SizeId, string>,
    uses: {
      '3x4': 'Thường dùng cho hồ sơ xin việc, sơ yếu lý lịch, giấy tờ hành chính, thẻ dự thi.',
      '4x6': 'Thường dùng cho hồ sơ hộ chiếu, visa, bằng cấp, hồ sơ chuyên ngành.',
      '2x3': 'Thường dùng cho thẻ sinh viên, thẻ học sinh, thẻ nhân viên.',
      '35x45': 'Cỡ phổ biến của nhiều loại hộ chiếu, visa nước ngoài.',
      '2x2in': 'Cỡ ảnh hộ chiếu, visa Mỹ.',
    } as Record<SizeId, string>,
    check: 'Hãy kiểm tra yêu cầu cụ thể (cỡ, màu nền, tỉ lệ khuôn mặt) của nơi bạn nộp hồ sơ.',
    bgNote:
      'FastKit không tự đổi hay xoá phông nền. Hãy chụp trên nền trắng hoặc xanh nhạt, đủ sáng, nhìn thẳng vào máy.',
    drop: 'Chọn ảnh chân dung của bạn',
    loading: 'Đang mở ảnh…',
    frame: 'Khung ảnh thẻ',
    frameHelp:
      'Kéo ảnh để căn mặt vào hình bầu dục: đỉnh đầu chạm vạch trên, cằm ở vạch dưới, mắt trên đường ngang. Bàn phím: mũi tên để di chuyển, + / − để phóng to, thu nhỏ.',
    frameLabel: 'Khung ảnh thẻ. Mũi tên để di chuyển ảnh, phím cộng/trừ để phóng to, thu nhỏ.',
    guides: 'Hiện đường căn chỉnh',
    zoomIn: 'Phóng to',
    zoomOut: 'Thu nhỏ',
    rotate: 'Xoay nhẹ cho thẳng mặt',
    resetView: 'Căn lại từ đầu',
    notCovered: 'Ảnh chưa phủ kín khung — phần trống sẽ thành màu trắng. Hãy phóng to hoặc kéo lại ảnh.',
    make: 'Tạo ảnh thẻ',
    other: 'Chọn ảnh khác',
    single: 'Ảnh thẻ {size}',
    singleInfo: '{w}×{h} px · {dpi} DPI · {bytes}',
    sheet: 'Trang in 10×15 cm',
    sheetInfo: '{n} ảnh trên giấy ảnh 10×15 cm (4×6 inch), có viền cắt mảnh · {bytes}',
    pdf: 'Tải PDF khổ A4 ({n} ảnh)',
    pdfBusy: 'Đang tạo PDF…',
    printTip:
      'Khi in, chọn “Kích thước thực tế” hoặc tỉ lệ 100% (không chọn “Vừa trang”) để ảnh in ra đúng cỡ. Có thể mang file trang in 10×15 cm ra tiệm in ảnh.',
    altSingle: 'Ảnh thẻ {size} đã cắt',
    altSheet: 'Trang in gồm {n} ảnh thẻ {size}',
    fileSingle: 'anh-the-{size}.jpg',
    fileSheet: 'trang-in-anh-the-{size}-10x15cm.jpg',
    filePdf: 'anh-the-{size}-A4.pdf',
  },
  en: {
    size: 'Photo size',
    labels: {
      '3x4': '3×4 cm',
      '4x6': '4×6 cm',
      '2x3': '2×3 cm',
      '35x45': '35×45 mm',
      '2x2in': '2×2 in (51 mm)',
    } as Record<SizeId, string>,
    uses: {
      '3x4': 'Common for job applications and official documents in Vietnam.',
      '4x6': 'Common for passports, visas and diplomas in Vietnam.',
      '2x3': 'Common for student and employee ID cards.',
      '35x45': 'Used by many passports and visas (e.g. UK, Schengen area).',
      '2x2in': 'US passport and visa size.',
    } as Record<SizeId, string>,
    check:
      'Always check the exact rules (size, background color, head size) of the office you are applying to.',
    bgNote:
      "FastKit doesn't change or remove the background. Take your photo against a plain white or light-blue wall, in good light, looking straight at the camera.",
    drop: 'Choose a portrait photo',
    loading: 'Opening image…',
    frame: 'Photo frame',
    frameHelp:
      'Drag the photo to fit your face in the oval: top of the head on the upper line, chin on the lower line, eyes on the dashed line. Keyboard: arrows move, + / − zoom.',
    frameLabel: 'ID photo frame. Arrow keys move the photo, plus and minus zoom.',
    guides: 'Show alignment guides',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    rotate: 'Straighten (slight rotation)',
    resetView: 'Reset position',
    notCovered: "The photo doesn't fill the frame — empty areas will be white. Zoom in or move the photo.",
    make: 'Create ID photo',
    other: 'Choose another photo',
    single: '{size} ID photo',
    singleInfo: '{w}×{h} px · {dpi} DPI · {bytes}',
    sheet: '4×6 in print sheet',
    sheetInfo: '{n} photos on a 4×6 in (10×15 cm) print with thin cut lines · {bytes}',
    pdf: 'Download A4 PDF ({n} photos)',
    pdfBusy: 'Creating PDF…',
    printTip:
      'When printing, choose “Actual size” or 100% scale (not “Fit to page”) so the photos come out at the right size. You can also take the 4×6 in sheet to any photo print shop.',
    altSingle: 'Cropped {size} ID photo',
    altSheet: 'Print sheet with {n} {size} ID photos',
    fileSingle: 'id-photo-{size}.jpg',
    fileSheet: 'id-photo-{size}-4x6in-sheet.jpg',
    filePdf: 'id-photos-{size}-A4.pdf',
  },
} as const;

const fill = (s: string, v: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ''));

/** Thu nhỏ ảnh làm việc để thao tác mượt và giảm bộ nhớ. */
async function toWorkingBitmap(src: ImageBitmap): Promise<ImageBitmap> {
  const long = Math.max(src.width, src.height);
  if (long <= WORK_MAX) return src;
  const k = WORK_MAX / long;
  try {
    const out = await createImageBitmap(src, {
      resizeWidth: Math.round(src.width * k),
      resizeHeight: Math.round(src.height * k),
      resizeQuality: 'high',
    });
    src.close();
    return out;
  } catch {
    return src;
  }
}

/** Vẽ ảnh dưới khung ra canvas `width`×`height` (nền trắng). */
function paint(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  bmp: ImageBitmap,
  view: View,
  aspect: number,
  width: number,
  height: number,
) {
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  const p = drawParams(view, bmp.width, bmp.height, aspect, width);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(p.tx, p.ty);
  ctx.rotate(p.rad);
  ctx.drawImage(bmp, p.dx, p.dy, p.dw, p.dh);
  ctx.restore();
}

/** Ảnh thẻ đúng cỡ: vẽ ở 4× rồi thu nhỏ từng nửa để ảnh mịn trên mọi trình duyệt. */
function renderPhoto(bmp: ImageBitmap, view: View, size: PhotoSize) {
  const { width, height } = photoPx(size);
  const aspect = aspectOf(size);
  let w = width * 4;
  let h = Math.round((w * height) / width);
  let cur = createCanvas(w, h);
  paint(get2d(cur), bmp, view, aspect, w, h);
  while (w > width) {
    const nw = Math.max(width, Math.round(w / 2));
    const nh = nw === width ? height : Math.round(h / 2);
    const next = createCanvas(nw, nh);
    const ctx = get2d(next);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(cur, 0, 0, nw, nh);
    cur.width = 0;
    cur.height = 0;
    cur = next;
    w = nw;
    h = nh;
  }
  return cur;
}

async function jpegWithDpi(c: HTMLCanvasElement | OffscreenCanvas): Promise<Blob> {
  const blob = await canvasToBlob(c, 'image/jpeg', 0.95);
  const bytes = setJpegDpi(new Uint8Array(await blob.arrayBuffer()), DPI);
  return new Blob([bytes as BlobPart], { type: 'image/jpeg' });
}

interface Output {
  photo: Blob;
  photoUrl: string;
  sheet: Blob;
  sheetUrl: string;
  count: number;
  sheetW: number;
  sheetH: number;
}

function FrameEditor(props: {
  bmp: ImageBitmap;
  size: PhotoSize;
  view: View;
  onView: (v: View) => void;
  guides: boolean;
  locale: Locale;
}) {
  const { bmp, size, view, onView } = props;
  const L = T[props.locale];
  const aspect = aspectOf(size);
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [avail, setAvail] = useState(0);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const viewRef = useRef(view);
  viewRef.current = view;

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const measure = () => setAvail(el.clientWidth);
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);

  const maxH = typeof window !== 'undefined' ? Math.max(260, Math.min(window.innerHeight * 0.6, 520)) : 420;
  const dw = Math.max(1, Math.floor(Math.min(avail, 360, maxH / aspect)));
  const dh = Math.round(dw * aspect);

  useEffect(() => {
    const c = canvas.current;
    if (!c || !avail) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(dw * dpr);
    c.height = Math.round(dh * dpr);
    const ctx = c.getContext('2d');
    if (ctx) paint(ctx, bmp, view, aspect, c.width, c.height);
  }, [bmp, view, dw, dh, aspect, avail]);

  // Điểm (theo đơn vị khung) dưới con trỏ
  const toFrame = (clientX: number, clientY: number) => {
    const r = canvas.current!.getBoundingClientRect();
    return { fx: (clientX - r.left) / r.width, fy: ((clientY - r.top) / r.height) * aspect };
  };

  const onDown = (e: PointerEvent) => {
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const onMove = (e: PointerEvent) => {
    const map = pointers.current;
    const prev = map.get(e.pointerId);
    if (!prev) return;
    const v = viewRef.current;
    if (map.size === 1) {
      onView(panView(v, (e.clientX - prev.x) / dw, (e.clientY - prev.y) / dw, aspect));
    } else if (map.size === 2) {
      // Chụm/mở hai ngón để zoom
      const other = [...map.entries()].find(([id]) => id !== e.pointerId)![1];
      const d0 = Math.hypot(prev.x - other.x, prev.y - other.y);
      const d1 = Math.hypot(e.clientX - other.x, e.clientY - other.y);
      if (d0 > 0) {
        const { fx, fy } = toFrame((e.clientX + other.x) / 2, (e.clientY + other.y) / 2);
        onView(zoomView(v, d1 / d0, aspect, fx, fy));
      }
    }
    map.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const onUp = (e: PointerEvent) => {
    pointers.current.delete(e.pointerId);
  };
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const { fx, fy } = toFrame(e.clientX, e.clientY);
    onView(zoomView(viewRef.current, e.deltaY < 0 ? 1.08 : 1 / 1.08, aspect, fx, fy));
  };
  const onKey = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 0.05 : 0.01;
    const v = viewRef.current;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    if (moves[e.key]) {
      e.preventDefault();
      onView(panView(v, moves[e.key]![0], moves[e.key]![1], aspect));
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      onView(zoomView(v, 1.08, aspect));
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      onView(zoomView(v, 1 / 1.08, aspect));
    }
  };

  const g = guideFor(size);
  const VH = 100 * aspect;
  return (
    <div ref={wrap} class="w-full">
      {avail > 0 && (
        <div
          role="group"
          tabIndex={0}
          aria-label={L.frameLabel}
          class="border-line relative mx-auto cursor-grab touch-none overflow-hidden rounded-md border select-none active:cursor-grabbing"
          style={{ width: `${dw}px`, height: `${dh}px` }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onWheel={onWheel}
          onKeyDown={onKey}
        >
          <canvas
            ref={canvas}
            class="block"
            style={{ width: `${dw}px`, height: `${dh}px` }}
            aria-hidden="true"
          />
          {props.guides && (
            <svg
              class="pointer-events-none absolute inset-0 h-full w-full"
              viewBox={`0 0 100 ${VH}`}
              aria-hidden="true"
              fill="none"
            >
              {/* Viền tối dưới nét trắng → thấy rõ trên cả ảnh sáng lẫn tối */}
              {[
                { stroke: 'rgba(0,0,0,0.45)', w: 3 },
                { stroke: '#ffffff', w: 1.5 },
              ].map((s) => (
                <g key={s.w} stroke={s.stroke} stroke-width={s.w} vector-effect="non-scaling-stroke">
                  <ellipse
                    cx={50}
                    cy={((g.crown + g.chin) / 2) * VH}
                    rx={g.faceRx * 100}
                    ry={((g.chin - g.crown) / 2) * VH}
                    vector-effect="non-scaling-stroke"
                  />
                  <line
                    x1={20}
                    x2={80}
                    y1={g.crown * VH}
                    y2={g.crown * VH}
                    vector-effect="non-scaling-stroke"
                  />
                  <line
                    x1={20}
                    x2={80}
                    y1={g.chin * VH}
                    y2={g.chin * VH}
                    vector-effect="non-scaling-stroke"
                  />
                  <line
                    x1={10}
                    x2={90}
                    y1={g.eye * VH}
                    y2={g.eye * VH}
                    stroke-dasharray="4 3"
                    vector-effect="non-scaling-stroke"
                  />
                  <line
                    x1={50}
                    x2={50}
                    y1={0}
                    y2={VH}
                    stroke-dasharray="2 4"
                    vector-effect="non-scaling-stroke"
                  />
                </g>
              ))}
            </svg>
          )}
        </div>
      )}
    </div>
  );
}

export default function Tool({ toolId, locale, variant }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const order = SIZE_ORDER[locale];
  const [sizeId, setSizeId] = useState<SizeId>(isSizeId(variant) ? variant : order[0]!);
  const size = SIZES[sizeId];
  const aspect = aspectOf(size);
  const [bmp, setBmp] = useState<ImageBitmap | null>(null);
  const [view, setView] = useState<View>(() => initialView(aspect));
  const [guides, setGuides] = useState(true);
  const [busy, setBusy] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [out, setOut] = useState<Output | null>(null);
  const bmpRef = useRef<ImageBitmap | null>(null);
  const outRef = useRef<Output | null>(null);
  const rotId = useId('rot');
  const guideId = useId('g');

  const setOutput = (o: Output | null) => {
    if (outRef.current) {
      URL.revokeObjectURL(outRef.current.photoUrl);
      URL.revokeObjectURL(outRef.current.sheetUrl);
    }
    outRef.current = o;
    setOut(o);
  };
  const setBitmap = (b: ImageBitmap | null) => {
    bmpRef.current?.close();
    bmpRef.current = b;
    setBmp(b);
  };
  useEffect(
    () => () => {
      bmpRef.current?.close();
      if (outRef.current) {
        URL.revokeObjectURL(outRef.current.photoUrl);
        URL.revokeObjectURL(outRef.current.sheetUrl);
      }
    },
    [],
  );

  const changeView = (v: View) => {
    setView(v);
    if (outRef.current) setOutput(null);
  };

  const open = async (files: CheckedFile[]) => {
    const f = files[0];
    if (!f) return;
    setError(null);
    setBusy(true);
    setOutput(null);
    try {
      const b = await toWorkingBitmap(await decodeImage(f.file, f.kind));
      setBitmap(b);
      setView(initialView(aspect));
    } catch (e) {
      setError(describeError(e, ui, f.file.name));
    } finally {
      setBusy(false);
    }
  };

  const changeSize = (id: SizeId) => {
    setSizeId(id);
    setView(initialView(aspectOf(SIZES[id])));
    setOutput(null);
  };

  const make = async () => {
    if (!bmp) return;
    setBusy(true);
    setError(null);
    try {
      const photoCanvas = renderPhoto(bmp, view, size);
      const photo = await jpegWithDpi(photoCanvas);
      const lay = layoutSheet(SHEET_10x15, size);
      const sheetCanvas = createCanvas(lay.width, lay.height);
      const ctx = get2d(sheetCanvas);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, lay.width, lay.height);
      // Viền cắt mảnh màu xám nhạt quanh từng ảnh
      ctx.strokeStyle = '#b4b4b4';
      ctx.lineWidth = 1;
      for (const c of lay.cells) {
        ctx.drawImage(photoCanvas, c.x, c.y, lay.photoW, lay.photoH);
        ctx.strokeRect(c.x - 0.5, c.y - 0.5, lay.photoW + 1, lay.photoH + 1);
      }
      const sheet = await jpegWithDpi(sheetCanvas);
      photoCanvas.width = 0;
      sheetCanvas.width = 0;
      setOutput({
        photo,
        photoUrl: URL.createObjectURL(photo),
        sheet,
        sheetUrl: URL.createObjectURL(sheet),
        count: lay.count,
        sheetW: lay.width,
        sheetH: lay.height,
      });
    } catch (e) {
      setError(describeError(e, ui));
    } finally {
      setBusy(false);
    }
  };

  /** PDF khổ A4: thư viện PDF chỉ tải khi người dùng bấm. */
  const makePdf = async () => {
    if (!out) return;
    setPdfBusy(true);
    try {
      const { PDFDocument, rgb } = await import('@cantoo/pdf-lib');
      const lay = layoutSheet(SHEET_A4, size);
      const pdf = await PDFDocument.create();
      const page = pdf.addPage([mmToPt(lay.wMm), mmToPt(lay.hMm)]);
      const img = await pdf.embedJpg(new Uint8Array(await out.photo.arrayBuffer()));
      const w = mmToPt(size.wMm);
      const h = mmToPt(size.hMm);
      for (const c of lay.cells) {
        const x = mmToPt(c.xMm);
        const y = mmToPt(lay.hMm - c.yMm - size.hMm); // PDF tính toạ độ từ dưới lên
        page.drawImage(img, { x, y, width: w, height: h });
        page.drawRectangle({ x, y, width: w, height: h, borderColor: rgb(0.7, 0.7, 0.7), borderWidth: 0.3 });
      }
      const bytes = await pdf.save();
      downloadBlob(
        new Blob([bytes as BlobPart], { type: 'application/pdf' }),
        fill(L.filePdf, { size: sizeId }),
      );
    } catch (e) {
      setError(describeError(e, ui));
    } finally {
      setPdfBusy(false);
    }
  };

  const reset = () => {
    setBitmap(null);
    setOutput(null);
    setError(null);
  };

  const covered = bmp ? coversFrame(view, bmp.width, bmp.height, aspect) : true;
  const label = L.labels[sizeId];
  const px = photoPx(size);
  const a4Count = layoutSheet(SHEET_A4, size).count;

  return (
    <div class="space-y-6">
      <div class="card space-y-3 p-4 sm:p-5">
        <Seg<SizeId>
          label={L.size}
          value={sizeId}
          options={order.map((id) => ({ value: id, label: L.labels[id] }))}
          onChange={changeSize}
          hint={
            <>
              {L.uses[sizeId]} {px.width}×{px.height} px @ {DPI} DPI. {L.check}
            </>
          }
        />
        <p class="alert-info">
          <Icon name="info" class="mt-0.5 shrink-0" />
          <span>{L.bgNote}</span>
        </p>
      </div>

      {!bmp ? (
        <div class="space-y-3">
          <Dropzone
            locale={locale}
            accept={ACCEPT}
            onFiles={open}
            toolId={toolId}
            paste
            title={L.drop}
            disabled={busy}
          />
          {busy && (
            <p class="hint" aria-live="polite">
              {L.loading}
            </p>
          )}
        </div>
      ) : (
        <div class="card space-y-4 p-4 sm:p-5">
          <FrameEditor
            bmp={bmp}
            size={size}
            view={view}
            onView={changeView}
            guides={guides}
            locale={locale}
          />
          <p class="hint text-center">{L.frameHelp}</p>
          {!covered && <p class="alert-warning">{L.notCovered}</p>}
          <div class="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              class="btn-secondary min-w-11 text-xl"
              onClick={() => changeView(zoomView(view, 1 / 1.15, aspect))}
              aria-label={L.zoomOut}
              title={L.zoomOut}
            >
              −
            </button>
            <span class="text-muted w-14 text-center text-sm tabular-nums" aria-live="polite">
              {Math.round(view.zoom * 100)}%
            </span>
            <button
              type="button"
              class="btn-secondary min-w-11 text-xl"
              onClick={() => changeView(zoomView(view, 1.15, aspect))}
              aria-label={L.zoomIn}
              title={L.zoomIn}
            >
              +
            </button>
            <button type="button" class="btn-ghost btn-sm" onClick={() => changeView(initialView(aspect))}>
              <Icon name="refresh" size={16} />
              {L.resetView}
            </button>
          </div>
          <div>
            <label for={rotId} class="label flex justify-between">
              <span>{L.rotate}</span>
              <span class="text-primary tabular-nums">
                {view.rot.toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-US')}°
              </span>
            </label>
            <input
              id={rotId}
              type="range"
              min={-ROT_MAX}
              max={ROT_MAX}
              step={0.5}
              value={view.rot}
              class="accent-primary h-11 w-full cursor-pointer"
              onInput={(e) => changeView(clampView({ ...view, rot: Number(e.currentTarget.value) }, aspect))}
            />
          </div>
          <label class="check" for={guideId}>
            <input
              id={guideId}
              type="checkbox"
              checked={guides}
              onChange={(e) => setGuides(e.currentTarget.checked)}
            />
            <span>{L.guides}</span>
          </label>
          <div class="flex flex-wrap gap-2">
            <button type="button" class="btn-primary" onClick={make} disabled={busy}>
              <Icon name="id-photo" />
              {busy ? ui.processing : L.make}
            </button>
            <button type="button" class="btn-secondary" onClick={reset} disabled={busy}>
              {L.other}
            </button>
          </div>
        </div>
      )}

      <ErrorMessage messages={error} />

      <div aria-live="polite">
        {out && (
          <div class="space-y-4">
            <div class="grid gap-4 sm:grid-cols-2">
              <div class="card flex flex-col items-center gap-3 p-4 text-center">
                <h3 class="font-semibold">{fill(L.single, { size: label })}</h3>
                <img
                  src={out.photoUrl}
                  alt={fill(L.altSingle, { size: label })}
                  width={px.width}
                  height={px.height}
                  class="border-line h-auto max-h-64 w-auto max-w-full border"
                />
                <p class="text-muted text-sm">
                  {fill(L.singleInfo, {
                    w: px.width,
                    h: px.height,
                    dpi: DPI,
                    bytes: formatBytes(out.photo.size, locale),
                  })}
                </p>
                <DownloadButton
                  blob={out.photo}
                  filename={fill(L.fileSingle, { size: sizeId })}
                  locale={locale}
                />
              </div>
              <div class="card flex flex-col items-center gap-3 p-4 text-center">
                <h3 class="font-semibold">{L.sheet}</h3>
                <img
                  src={out.sheetUrl}
                  alt={fill(L.altSheet, { n: out.count, size: label })}
                  width={out.sheetW}
                  height={out.sheetH}
                  class="border-line h-auto max-h-64 w-auto max-w-full border"
                />
                <p class="text-muted text-sm">
                  {fill(L.sheetInfo, { n: out.count, bytes: formatBytes(out.sheet.size, locale) })}
                </p>
                <div class="flex flex-wrap justify-center gap-2">
                  <DownloadButton
                    blob={out.sheet}
                    filename={fill(L.fileSheet, { size: sizeId })}
                    locale={locale}
                  />
                  <button type="button" class="btn-secondary" onClick={makePdf} disabled={pdfBusy}>
                    <Icon name="file" />
                    {pdfBusy ? L.pdfBusy : fill(L.pdf, { n: a4Count })}
                  </button>
                </div>
              </div>
            </div>
            <p class="alert-info">
              <Icon name="info" class="mt-0.5 shrink-0" />
              <span>{L.printTip}</span>
            </p>
            <button type="button" class="btn-secondary" onClick={reset}>
              <Icon name="refresh" />
              {ui.reset}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
