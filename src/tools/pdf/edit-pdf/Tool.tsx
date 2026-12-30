/**
 * Sửa PDF: thêm chữ (tiếng Việt, font Nunito nhúng), ảnh, hình chữ nhật, đường thẳng, mũi tên, nét vẽ tay,
 * tô sáng lên trang; chọn/kéo/đổi cỡ/xoá; hoàn tác/làm lại. Chữ có sẵn trong PDF KHÔNG sửa được — chỉ phủ
 * nội dung mới lên trên (che chữ cũ bằng ô nền trắng).
 * Trang render bằng pdf.js, đối tượng vẽ trên lớp SVG; lưu bằng pdf-lib trong Web Worker (op 'edit' của
 * src/lib/pdf-kit). Mọi thứ xử lý trong trình duyệt, không tải file lên đâu.
 */
import { useEffect, useReducer, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { FileKind } from '@/tools/registry';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { Icon } from '@/ui/Icon';
import { withSuffix } from '@/lib/security/filename';
import { validateFiles } from '@/lib/security/validate-files';
import { formatBytes } from '@/lib/format';
import { fmt, t } from '@/i18n';
import { pdfBlob } from '@/lib/pdf/client';
import { canvasBlob, releaseCanvas } from '@/lib/pdf/pdfjs';
import { PDF_T } from '@/lib/pdf/strings';
import { usePdfFile } from '@/lib/pdf/usePdfFile';
import { FileBar } from '@/lib/pdf/FileBar';
import { ResultCard } from '@/lib/pdf/ResultCard';
import { runKitTask } from '@/lib/pdf-kit/client';
import { loadFonts } from '@/lib/pdf-kit/fonts';
import { imageFileToPng, type PngImage } from '@/lib/pdf-kit/image';
import { KIT_T } from '@/lib/pdf-kit/strings';
import { useStoredOpts, num, bool, hex } from '@/lib/pdf-kit/useStoredOpts';
import { PdfDrop, useJob } from '@/lib/pdf-kit/ui';
import {
  compactImageRefs,
  countByPage,
  histInit,
  histReduce,
  moveObj,
  placeImage,
  type EditObj,
  type HistAction,
  type History,
  type ToolKind,
} from './logic';
import { Surface, useFontsReady, type Style } from './Surface';
import { Panel } from './Panel';
import { EditIcon, type EditIconName } from './icons';

const T = {
  vi: {
    dropTitle: 'Kéo thả file PDF cần sửa vào đây',
    notice:
      'Công cụ thêm nội dung MỚI lên trên trang. Chữ có sẵn trong PDF không sửa trực tiếp được: muốn thay chữ cũ, hãy vẽ ô chữ nhật nền trắng đè lên rồi gõ chữ mới, hoặc dùng công cụ Che thông tin PDF.',
    toolbar: 'Công cụ sửa PDF',
    tools: {
      select: 'Chọn, di chuyển',
      text: 'Chữ',
      rect: 'Hình chữ nhật',
      line: 'Đường thẳng',
      arrow: 'Mũi tên',
      pen: 'Vẽ tay',
      highlight: 'Tô sáng',
    },
    hints: {
      select: 'Bấm vào đối tượng để chọn, kéo để di chuyển, kéo chấm tròn để đổi cỡ.',
      text: 'Bấm vào chỗ cần ghi chữ trên trang, rồi gõ nội dung ở khung Thuộc tính.',
      rect: 'Kéo trên trang để vẽ hình chữ nhật. Bật Tô nền màu trắng để che nội dung cũ.',
      line: 'Kéo trên trang để vẽ đường thẳng (giữ Shift để thẳng góc 45°).',
      arrow: 'Kéo từ gốc tới đầu mũi tên (giữ Shift để thẳng góc 45°).',
      pen: 'Giữ và kéo để vẽ tự do bằng chuột, bút cảm ứng hoặc ngón tay.',
      highlight: 'Kéo trên trang để tô sáng một vùng (như bút dạ quang).',
    },
    image: 'Chèn ảnh',
    imageHint: 'Chèn ảnh PNG, JPG hoặc WebP',
    imageLoading: 'Đang đọc ảnh…',
    undo: 'Hoàn tác (Ctrl+Z)',
    redo: 'Làm lại (Ctrl+Y)',
    del: 'Xoá đối tượng đang chọn (Delete)',
    clear: 'Xoá mọi thứ đã thêm trên trang này',
    zoomIn: 'Phóng to',
    zoomOut: 'Thu nhỏ',
    fit: 'Vừa khung',
    zoom: 'Mức phóng',
    newText: 'Nhập chữ',
    page: 'Trang {n}',
    items: {
      text: 'Chữ: {text}',
      image: 'Ảnh',
      rect: 'Hình chữ nhật',
      line: 'Đường thẳng',
      arrow: 'Mũi tên',
      pen: 'Nét vẽ tay',
      highlight: 'Vùng tô sáng',
    },
    status: '{count} đối tượng trên {pages} trang.',
    nothing: 'Chưa thêm gì vào trang.',
    run: 'Lưu PDF',
    running: 'Đang lưu…',
    summary: 'Đã sửa {pages} trang · {size}',
    back: 'Tiếp tục sửa',
    suffix: '-da-sua',
  },
  en: {
    dropTitle: 'Drop the PDF to edit here',
    notice:
      'This tool adds NEW content on top of the page. Existing text in the PDF cannot be edited directly: to replace old text, draw a white-filled rectangle over it and type new text, or use the Redact PDF tool.',
    toolbar: 'PDF editing tools',
    tools: {
      select: 'Select, move',
      text: 'Text',
      rect: 'Rectangle',
      line: 'Line',
      arrow: 'Arrow',
      pen: 'Draw',
      highlight: 'Highlight',
    },
    hints: {
      select: 'Click an object to select it, drag to move, drag a dot to resize.',
      text: 'Click where you want to write, then type in the Properties box.',
      rect: 'Drag on the page to draw a rectangle. Turn on a white Fill to cover old content.',
      line: 'Drag on the page to draw a line (hold Shift to snap to 45°).',
      arrow: 'Drag from the tail to the arrow tip (hold Shift to snap to 45°).',
      pen: 'Press and drag to draw freely with a mouse, stylus or finger.',
      highlight: 'Drag on the page to highlight an area, like a marker pen.',
    },
    image: 'Insert image',
    imageHint: 'Insert a PNG, JPG or WebP image',
    imageLoading: 'Reading image…',
    undo: 'Undo (Ctrl+Z)',
    redo: 'Redo (Ctrl+Y)',
    del: 'Delete selected object (Delete)',
    clear: 'Remove everything added on this page',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    fit: 'Fit width',
    zoom: 'Zoom level',
    newText: 'Type here',
    page: 'Page {n}',
    items: {
      text: 'Text: {text}',
      image: 'Image',
      rect: 'Rectangle',
      line: 'Line',
      arrow: 'Arrow',
      pen: 'Drawing',
      highlight: 'Highlight',
    },
    status: '{count} objects on {pages} pages.',
    nothing: 'Nothing added yet.',
    run: 'Save PDF',
    running: 'Saving…',
    summary: 'Edited {pages} pages · {size}',
    back: 'Keep editing',
    suffix: '-edited',
  },
} as const;

const TOOLS: { id: ToolKind; icon: EditIconName }[] = [
  { id: 'select', icon: 'select' },
  { id: 'text', icon: 'text' },
  { id: 'rect', icon: 'rect' },
  { id: 'line', icon: 'line' },
  { id: 'arrow', icon: 'arrow' },
  { id: 'pen', icon: 'pen' },
  { id: 'highlight', icon: 'highlight' },
];

const sanitizeStyle = (v: Partial<Style>): Style => ({
  textSize: num(v.textSize, 4, 200, 14),
  textColor: hex(v.textColor, '#111827'),
  bold: bool(v.bold, false),
  color: hex(v.color, '#dc2626'),
  width: num(v.width, 0.5, 20, 2),
  rectWidth: num(v.rectWidth, 0, 20, 2),
  fillOn: bool(v.fillOn, false),
  fill: hex(v.fill, '#ffffff'),
  hl: hex(v.hl, '#fde047'),
});

/** Ảnh đã chèn: PNG (từ PNG/WebP, giữ nền trong suốt) hoặc JPEG (đã xoay theo EXIF). */
type ImgAsset = PngImage;

const MAX_IMAGE_SIDE = 3000;

async function loadImageAsset(file: File, kind: FileKind): Promise<ImgAsset> {
  if (kind !== 'jpeg') return imageFileToPng(file, { maxSide: MAX_IMAGE_SIDE });
  // JPEG: vẽ lại qua canvas để áp hướng xoay EXIF (pdf-lib không đọc EXIF), giữ định dạng JPEG cho nhẹ
  const bmp = await createImageBitmap(file);
  try {
    const k = Math.min(1, MAX_IMAGE_SIDE / Math.max(bmp.width, bmp.height));
    const width = Math.max(1, Math.round(bmp.width * k));
    const height = Math.max(1, Math.round(bmp.height * k));
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    try {
      const ctx = c.getContext('2d');
      if (!ctx) throw new Error('canvas');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(bmp, 0, 0, width, height);
      const blob = await canvasBlob(c, 'image/jpeg', 0.92);
      return { bytes: await blob.arrayBuffer(), width, height, url: URL.createObjectURL(blob) };
    } finally {
      releaseCanvas(c);
    }
  } finally {
    bmp.close();
  }
}

let nextId = 1;
const reducer = (h: History<EditObj[]>, a: HistAction<EditObj[]>) => histReduce(h, a);

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const K = KIT_T[locale];
  const P = PDF_T[locale];
  const { pdf, loading, error: openError, open, clear } = usePdfFile(locale);
  const [hist, dispatch] = useReducer(reducer, histInit<EditObj[]>([]));
  const objects = hist.present;
  const [tool, setTool] = useState<ToolKind>('select');
  const [selected, setSelected] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const [zoom, setZoom] = useState<number | 'fit'>('fit');
  const [scale, setScale] = useState(1);
  const [pageSize, setPageSize] = useState<{ w: number; h: number } | null>(null);
  const [imgs, setImgs] = useState<ImgAsset[]>([]);
  const [imgBusy, setImgBusy] = useState(false);
  const [imgError, setImgError] = useState<string | null>(null);
  const [style, setStyle] = useStoredOpts<Style>('edit-pdf:opts', sanitizeStyle);
  const job = useJob(locale);
  const [result, setResult] = useState<{ blob: Blob; name: string; pages: number } | null>(null);
  const fontsVersion = useFontsReady();
  const root = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [focusText, setFocusText] = useState(0);
  const imgsRef = useRef(imgs);
  imgsRef.current = imgs;

  const revokeAll = () => imgsRef.current.forEach((i) => URL.revokeObjectURL(i.url));
  useEffect(() => revokeAll, []);

  // Tài liệu mới → làm lại từ đầu
  useEffect(() => {
    dispatch({ type: 'reset', next: [] });
    setSelected(null);
    setPage(0);
    setTool('select');
    revokeAll();
    setImgs([]);
  }, [pdf]);

  useEffect(() => {
    if (focusText) textRef.current?.focus();
  }, [focusText]);

  const apply = (next: EditObj[], key?: string) => dispatch({ type: 'apply', next, key });

  /** Chọn đối tượng; khối chữ rỗng vừa rời khỏi thì bỏ luôn (không ghi lịch sử). */
  const select = (id: number | null) => {
    if (id === selected) return;
    const prev = objects.find((o) => o.id === selected);
    if (prev?.type === 'text' && !prev.text.trim()) dispatch({ type: 'preview', next: objects.filter((o) => o.id !== prev.id) });
    setSelected(id);
  };

  const sel = objects.find((o) => o.id === selected) ?? null;
  const real = objects.filter((o) => o.type !== 'text' || o.text.trim());
  const perPage = countByPage(real);

  const create = (o: EditObj) => {
    const id = nextId++;
    apply([...objects, { ...o, id } as EditObj]);
    setSelected(id);
    if (o.type === 'text') {
      setTool('select');
      setFocusText((n) => n + 1);
    }
  };

  const removeSelected = () => {
    if (selected == null) return;
    apply(objects.filter((o) => o.id !== selected));
    setSelected(null);
  };

  const changeSelected = (patch: Partial<EditObj>, field: string) => {
    if (!sel) return;
    apply(
      objects.map((o) => (o.id === sel.id ? ({ ...o, ...patch } as EditObj) : o)),
      `${field}:${sel.id}`,
    );
  };

  const goPage = (n: number) => {
    if (!pdf) return;
    const p = Math.max(0, Math.min(pdf.pages - 1, n));
    if (p !== page) {
      select(null);
      setPage(p);
    }
  };

  const chooseTool = (k: ToolKind) => {
    setTool(k);
    if (k !== 'select') select(null);
  };

  const onPickImage = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file || !pdf) return;
    setImgError(null);
    setImgBusy(true);
    try {
      const res = await validateFiles([file], { accept: ['png', 'jpeg', 'webp'], locale, maxFiles: 1 }, t(locale).ui);
      const ok = res.ok[0];
      if (!ok) {
        setImgError(res.errors.join(' ') || K.errors.badImage);
        return;
      }
      const asset = await loadImageAsset(ok.file, ok.kind);
      const index = imgsRef.current.length;
      setImgs((l) => [...l, asset]);
      const size = pageSize ?? { w: 595, h: 842 };
      const r = placeImage(asset.width, asset.height, size.w, size.h);
      const id = nextId++;
      apply([...objects, { id, page, type: 'image', img: index, ...r }]);
      setTool('select');
      setSelected(id);
    } catch {
      setImgError(K.errors.badImage);
    } finally {
      setImgBusy(false);
    }
  };

  // Phím tắt: Ctrl+Z / Ctrl+Y (Ctrl+Shift+Z), Delete, Esc, mũi tên để dịch đối tượng đang chọn
  useEffect(() => {
    if (!pdf || result) return;
    const onKey = (e: KeyboardEvent) => {
      if (job.busy) return;
      const target = e.target as HTMLElement | null;
      const typing = !!target && (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable);
      if (typing) return;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (mod && !e.altKey) {
        if (key === 'z' && !e.shiftKey) dispatch({ type: 'undo' });
        else if (key === 'y' || (key === 'z' && e.shiftKey)) dispatch({ type: 'redo' });
        else return;
        e.preventDefault();
        setSelected(null);
        return;
      }
      if (!sel) return;
      const inEditor = !target || target === document.body || !!root.current?.contains(target);
      if (!inEditor) return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        removeSelected();
      } else if (e.key === 'Escape') {
        select(null);
      } else if (e.key.startsWith('Arrow')) {
        const step = e.shiftKey ? 10 : 1;
        const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
        if (!d) return;
        e.preventDefault();
        apply(
          objects.map((o) => (o.id === sel.id ? moveObj(o, d[0]!, d[1]!) : o)),
          `nudge:${sel.id}`,
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const reset = () => {
    clear();
    setResult(null);
    job.setError(null);
  };

  const run = async () => {
    if (!pdf || !real.length) return;
    const { order, map } = compactImageRefs(real);
    const out = real.map((o) => (o.type === 'image' ? { ...o, img: map.get(o.img)! } : o));
    const texts = real.filter((o) => o.type === 'text');
    const res = await job.run(async (onProgress) => {
      const loaded = texts.length
        ? await loadFonts({ regular: texts.some((x) => !x.bold), bold: texts.some((x) => x.bold) })
        : { fonts: {}, transfer: [] as ArrayBuffer[] };
      const images = order.map((i) => imgs[i]!.bytes.slice(0));
      const buf = pdf.buffer.slice(0);
      return runKitTask({ op: 'edit', file: buf, fonts: loaded.fonts, images, objects: out }, [buf, ...loaded.transfer, ...images], {
        onProgress,
      });
    }, pdf.file.name);
    if (res) setResult({ blob: pdfBlob(res.pdfs[0]!), name: withSuffix(pdf.file.name, L.suffix, 'pdf'), pages: res.touched ?? perPage.size });
  };

  if (result) {
    return (
      <ResultCard
        locale={locale}
        blob={result.blob}
        filename={result.name}
        summary={fmt(L.summary, { pages: result.pages, size: formatBytes(result.blob.size, locale) })}
        onReset={reset}
      >
        <button type="button" class="btn-ghost btn-sm" onClick={() => setResult(null)}>
          <EditIcon name="undo" size={18} />
          {L.back}
        </button>
      </ResultCard>
    );
  }

  const notice = (
    <p class="alert-info">
      <Icon name="info" class="mt-0.5 shrink-0" />
      <span>{L.notice}</span>
    </p>
  );

  if (!pdf) {
    return (
      <div class="space-y-4">
        <PdfDrop locale={locale} toolId={toolId} title={L.dropTitle} loading={loading} error={openError} onFiles={open} />
        {notice}
      </div>
    );
  }

  const busy = job.busy;
  const btn = 'btn-ghost btn-sm aria-pressed:bg-primary aria-pressed:text-on-primary aria-pressed:hover:bg-primary-hover';
  const itemLabel = (o: EditObj) =>
    o.type === 'text' ? fmt(L.items.text, { text: o.text.trim().slice(0, 40) || L.newText }) : L.items[o.type];
  const zoomPct = Math.round((scale / (96 / 72)) * 100);
  const zoomTo = (f: number) => setZoom(Math.min(6, Math.max(0.25, scale * f)));

  return (
    <div class="space-y-4">
      <FileBar locale={locale} file={pdf.file} pages={pdf.pages} onChange={reset} disabled={busy} />
      {notice}

      <div ref={root} class="space-y-3">
        <div role="toolbar" aria-label={L.toolbar} class="card flex flex-wrap items-center gap-1 p-2">
          {TOOLS.map((x) => (
            <button
              key={x.id}
              type="button"
              class={btn}
              aria-pressed={tool === x.id}
              aria-label={L.tools[x.id]}
              title={L.tools[x.id]}
              disabled={busy}
              onClick={() => chooseTool(x.id)}
            >
              <EditIcon name={x.icon} />
              <span class="hidden xl:inline">{L.tools[x.id]}</span>
            </button>
          ))}
          <button
            type="button"
            class={btn}
            aria-label={L.imageHint}
            title={L.imageHint}
            disabled={busy || imgBusy}
            onClick={() => fileInput.current?.click()}
          >
            <EditIcon name="image" />
            <span class="hidden xl:inline">{L.image}</span>
          </button>
          <input
            ref={fileInput}
            type="file"
            class="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
            onChange={(e) => {
              const input = e.currentTarget;
              void onPickImage(input.files).finally(() => (input.value = ''));
            }}
          />
          <span class="bg-line mx-1 hidden h-6 w-px sm:block" aria-hidden="true" />
          <button
            type="button"
            class={btn}
            aria-label={L.undo}
            title={L.undo}
            disabled={busy || !hist.past.length}
            onClick={() => {
              dispatch({ type: 'undo' });
              setSelected(null);
            }}
          >
            <EditIcon name="undo" />
          </button>
          <button
            type="button"
            class={btn}
            aria-label={L.redo}
            title={L.redo}
            disabled={busy || !hist.future.length}
            onClick={() => {
              dispatch({ type: 'redo' });
              setSelected(null);
            }}
          >
            <EditIcon name="redo" />
          </button>
          <button type="button" class={btn} aria-label={L.del} title={L.del} disabled={busy || !sel} onClick={removeSelected}>
            <EditIcon name="trash" />
          </button>
          <button
            type="button"
            class={btn}
            aria-label={L.clear}
            title={L.clear}
            disabled={busy || !objects.some((o) => o.page === page)}
            onClick={() => {
              apply(objects.filter((o) => o.page !== page));
              setSelected(null);
            }}
          >
            <EditIcon name="clear" />
          </button>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-1">
            <button type="button" class="btn-icon" onClick={() => goPage(page - 1)} disabled={page <= 0} aria-label={K.prev}>
              <Icon name="chevron" class="rotate-180" />
            </button>
            <select class="field min-h-9 w-auto py-1" value={page} onChange={(e) => goPage(Number(e.currentTarget.value))} aria-label={K.goPage}>
              {Array.from({ length: pdf.pages }, (_, i) => (
                <option key={i} value={i}>
                  {fmt(K.pageNav, { n: i + 1, total: pdf.pages })}
                  {perPage.get(i) ? ` · ${perPage.get(i)}` : ''}
                </option>
              ))}
            </select>
            <button type="button" class="btn-icon" onClick={() => goPage(page + 1)} disabled={page >= pdf.pages - 1} aria-label={K.next}>
              <Icon name="chevron" />
            </button>
          </div>
          <div class="flex items-center gap-1" role="group" aria-label={L.zoom}>
            <button type="button" class="btn-icon" onClick={() => zoomTo(1 / 1.25)} aria-label={L.zoomOut} title={L.zoomOut}>
              <EditIcon name="zoomOut" />
            </button>
            <span class="text-muted min-w-12 text-center text-sm tabular-nums" aria-live="polite">
              {zoomPct}%
            </span>
            <button type="button" class="btn-icon" onClick={() => zoomTo(1.25)} aria-label={L.zoomIn} title={L.zoomIn}>
              <EditIcon name="zoomIn" />
            </button>
            <button
              type="button"
              class="btn-ghost btn-sm aria-pressed:bg-surface-2"
              aria-pressed={zoom === 'fit'}
              onClick={() => setZoom('fit')}
              title={L.fit}
            >
              <EditIcon name="fit" />
              <span class="hidden sm:inline">{L.fit}</span>
            </button>
          </div>
        </div>

        <p class="hint" aria-live="polite">
          {imgBusy ? L.imageLoading : L.hints[tool]}
        </p>
        <ErrorMessage messages={imgError} />

        <div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <Surface
            doc={pdf.doc}
            page={page}
            pageLabel={fmt(K.pageNav, { n: page + 1, total: pdf.pages })}
            loadingLabel={K.loadingPage}
            placeholder={L.newText}
            itemLabel={itemLabel}
            zoom={zoom}
            tool={tool}
            objects={objects}
            selected={selected}
            images={imgs}
            style={style}
            disabled={busy}
            fontsVersion={fontsVersion}
            onSelect={select}
            onCreate={create}
            onPreview={(next) => dispatch({ type: 'preview', next })}
            onCommit={(base, next) => dispatch({ type: 'commit', base, next })}
            onPageSize={setPageSize}
            onScale={setScale}
            onEditText={(id) => {
              setSelected(id);
              setFocusText((n) => n + 1);
            }}
          />
          <div class="space-y-3">
            <Panel
              locale={locale}
              tool={tool}
              obj={sel}
              style={style}
              textRef={textRef}
              disabled={busy}
              onChange={changeSelected}
              onStyle={setStyle}
              onDelete={removeSelected}
            />
          </div>
        </div>
      </div>

      <div class="space-y-3" aria-live="polite">
        <p class="text-sm">{real.length ? fmt(L.status, { count: real.length, pages: perPage.size }) : L.nothing}</p>
        <button type="button" class="btn-primary w-full sm:w-auto" disabled={busy || !real.length} onClick={run}>
          <Icon name="download" />
          {busy ? L.running : L.run}
        </button>
        {busy && <ProgressBar value={job.progress} label={L.running} />}
        <ErrorMessage messages={job.error} />
        <p class="hint">{P.privacy}</p>
      </div>
    </div>
  );
}
