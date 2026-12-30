/**
 * Ảnh → PDF: nhiều ảnh (JPG, PNG, WebP, GIF, BMP, AVIF, HEIC), sắp xếp thứ tự, chọn khổ trang/hướng/lề.
 * - JPEG không cần xoay (EXIF Orientation = 1) → nhúng NGUYÊN BẢN, không mã hoá lại (không giảm chất lượng).
 * - Ảnh khác: decode bằng decodeImage (main thread, HEIC tự dùng heic-to) → vẽ ra canvas →
 *   JPEG nếu không trong suốt, PNG nếu có kênh alpha.
 * - Dựng PDF bằng pdf-lib trong Web Worker.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { Dropzone } from '@/ui/Dropzone';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { Icon } from '@/ui/Icon';
import { moveItem } from '@/ui/FileList';
import type { FileKind } from '@/tools/registry';
import type { CheckedFile } from '@/lib/security/validate-files';
import { withExtension, withSuffix } from '@/lib/security/filename';
import { formatBytes } from '@/lib/format';
import { LIMITS } from '@/config/limits';
import { t, fmt } from '@/i18n';
import { canvasToBlob, decodeImage, drawToCanvas, get2d } from '@/lib/image/decode';
import { readJpegInfo } from '@/lib/pdf/jpeg';
import { runPdfTask, pdfBlob } from '@/lib/pdf/client';
import type { ImagePageInput } from '@/lib/pdf/tasks';
import { describePdfError, PDF_T } from '@/lib/pdf/strings';
import { SortableFileList } from '@/lib/pdf/SortableFileList';
import { ResultCard } from '@/lib/pdf/ResultCard';
import { computePlacement, type Margin, type Orientation, type PageSize } from './logic';

const ACCEPT: FileKind[] = ['jpeg', 'png', 'webp', 'gif', 'bmp', 'avif', 'heic'];
/** Định dạng có thể có kênh trong suốt → cần kiểm tra alpha. */
const MAY_HAVE_ALPHA: FileKind[] = ['png', 'webp', 'gif', 'bmp', 'avif', 'heic'];

const T = {
  vi: {
    dropTitle: 'Kéo thả ảnh cần chuyển thành PDF vào đây',
    add: 'Thêm ảnh',
    orderHint: 'Mỗi ảnh là một trang, theo thứ tự trong danh sách. Kéo tay nắm hoặc dùng nút mũi tên để đổi thứ tự.',
    size: 'Khổ trang',
    sizes: { a4: 'A4', letter: 'Letter', fit: 'Vừa khít ảnh' },
    orientation: 'Hướng trang',
    orientations: { auto: 'Tự động', portrait: 'Dọc', landscape: 'Ngang' },
    fitNote: 'Ở chế độ “Vừa khít ảnh”, mỗi trang có kích thước đúng bằng ảnh nên không cần chọn hướng.',
    margin: 'Lề',
    margins: { none: 'Không', small: 'Nhỏ', medium: 'Vừa' },
    convert: 'Tạo PDF',
    preparing: 'Đang chuẩn bị ảnh {n}/{total}…',
    building: 'Đang tạo PDF…',
    summary: '{pages} trang · {size}',
    imagesWord: 'anh',
  },
  en: {
    dropTitle: 'Drop the images to convert to PDF here',
    add: 'Add images',
    orderHint: 'Each image becomes one page, in the order shown. Drag the handle or use the arrow buttons to reorder.',
    size: 'Page size',
    sizes: { a4: 'A4', letter: 'Letter', fit: 'Fit to image' },
    orientation: 'Orientation',
    orientations: { auto: 'Auto', portrait: 'Portrait', landscape: 'Landscape' },
    fitNote: 'With “Fit to image”, each page matches its image size, so orientation does not apply.',
    margin: 'Margin',
    margins: { none: 'None', small: 'Small', medium: 'Medium' },
    convert: 'Create PDF',
    preparing: 'Preparing image {n} of {total}…',
    building: 'Building PDF…',
    summary: '{pages} pages · {size}',
    imagesWord: 'images',
  },
} as const;

interface Item {
  id: string;
  checked: CheckedFile;
  /** Object URL xem trước (không có với HEIC — đa số trình duyệt không hiển thị được). */
  thumb?: string;
}

/** Ảnh có điểm ảnh trong suốt không — đọc theo dải để không tốn gấp đôi bộ nhớ với ảnh lớn. */
function hasAlpha(canvas: HTMLCanvasElement | OffscreenCanvas): boolean {
  const ctx = get2d(canvas);
  const { width, height } = canvas;
  const strip = Math.max(1, Math.floor(4_000_000 / Math.max(1, width)));
  for (let y = 0; y < height; y += strip) {
    const h = Math.min(strip, height - y);
    const data = ctx.getImageData(0, y, width, h).data;
    for (let i = 3; i < data.length; i += 4) if (data[i]! < 255) return true;
  }
  return false;
}

/** Chuẩn bị dữ liệu một ảnh để nhúng vào PDF. */
async function prepare(item: Item): Promise<{ bytes: ArrayBuffer; format: 'jpeg' | 'png'; w: number; h: number }> {
  const { file, kind } = item.checked;
  if (kind === 'jpeg') {
    const bytes = await file.arrayBuffer();
    const info = readJpegInfo(new Uint8Array(bytes));
    if (info && info.orientation === 1 && [1, 3, 4].includes(info.components) && info.width > 0 && info.height > 0) {
      if (info.width * info.height > LIMITS.maxImagePixels) throw Object.assign(new Error('pixels'), { code: 'tooManyPixels' });
      return { bytes, format: 'jpeg', w: info.width, h: info.height };
    }
  }
  const bmp = await decodeImage(file, kind);
  try {
    const w = bmp.width;
    const h = bmp.height;
    // Ảnh không thể có alpha: vẽ trên nền trắng. Ảnh có thể có alpha: vẽ nguyên rồi kiểm tra —
    // không trong suốt thì xuất JPEG luôn từ canvas đó (không tốn thêm canvas thứ hai).
    const mayAlpha = MAY_HAVE_ALPHA.includes(kind);
    const c = mayAlpha ? drawToCanvas(bmp) : drawToCanvas(bmp, w, h, '#ffffff');
    try {
      const png = mayAlpha && hasAlpha(c);
      const blob = png ? await canvasToBlob(c, 'image/png') : await canvasToBlob(c, 'image/jpeg', 0.92);
      return { bytes: await blob.arrayBuffer(), format: png ? 'png' : 'jpeg', w, h };
    } finally {
      c.width = 0;
      c.height = 0;
    }
  } finally {
    bmp.close();
  }
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const P = PDF_T[locale];
  const ui = t(locale).ui;
  const [items, setItems] = useState<Item[]>([]);
  const [size, setSize] = useState<PageSize>('a4');
  const [orientation, setOrientation] = useState<Orientation>('auto');
  const [margin, setMargin] = useState<Margin>('small');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [result, setResult] = useState<{ blob: Blob; name: string; pages: number } | null>(null);
  const nextId = useRef(0);
  const itemsRef = useRef<Item[]>([]);
  itemsRef.current = items;
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
      for (const it of itemsRef.current) if (it.thumb) URL.revokeObjectURL(it.thumb);
    },
    [],
  );

  const addFiles = (files: CheckedFile[]) => {
    setResult(null);
    setErrors([]);
    const room = Math.max(0, LIMITS.maxFiles - items.length);
    if (files.length > room) setErrors([fmt(ui.errors.tooMany, { max: LIMITS.maxFiles })]);
    const fresh = files.slice(0, room).map((checked) => ({
      id: `i${nextId.current++}`,
      checked,
      thumb: checked.kind === 'heic' ? undefined : URL.createObjectURL(checked.file),
    }));
    setItems((prev) => [...prev, ...fresh]);
  };

  const remove = (i: number) =>
    setItems((prev) => {
      const it = prev[i];
      if (it?.thumb) URL.revokeObjectURL(it.thumb);
      return prev.filter((_, j) => j !== i);
    });

  const reset = () => {
    for (const it of items) if (it.thumb) URL.revokeObjectURL(it.thumb);
    setItems([]);
    setResult(null);
    setErrors([]);
    setProgress(0);
  };

  const run = async () => {
    if (!items.length) return;
    setBusy(true);
    setErrors([]);
    setProgress(0);
    const pages: ImagePageInput[] = [];
    try {
      for (let i = 0; i < items.length; i++) {
        const it = items[i]!;
        setStage(fmt(L.preparing, { n: i + 1, total: items.length }));
        let prepared;
        try {
          prepared = await prepare(it);
        } catch (e) {
          throw Object.assign(new Error(describePdfError(e, locale, it.checked.file.name)), { friendly: true });
        }
        pages.push({
          bytes: prepared.bytes,
          format: prepared.format,
          place: computePlacement(prepared.w, prepared.h, { size, orientation, margin }),
        });
        setProgress(((i + 1) / items.length) * 0.7);
        if (!alive.current) return;
      }
      setStage(L.building);
      const first = items[0]!.checked.file.name;
      const res = await runPdfTask(
        { op: 'images', pages },
        pages.map((p) => p.bytes),
        { onProgress: (v) => setProgress(0.7 + v * 0.3), timeoutMs: LIMITS.workerTimeoutMs * 2 },
      );
      if (!alive.current) return;
      setResult({
        blob: pdfBlob(res.pdfs[0]!),
        name: items.length === 1 ? withExtension(first, 'pdf') : withSuffix(first, `-${items.length}-${L.imagesWord}`, 'pdf'),
        pages: res.pages,
      });
    } catch (e) {
      if (!alive.current) return;
      const err = e as { friendly?: boolean; message?: string };
      setErrors([err.friendly ? String(err.message) : describePdfError(e, locale)]);
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  if (result) {
    return (
      <ResultCard
        locale={locale}
        blob={result.blob}
        filename={result.name}
        summary={fmt(L.summary, { pages: result.pages, size: formatBytes(result.blob.size, locale) })}
        onReset={reset}
      />
    );
  }

  const seg = <K extends string>(id: string, label: string, value: K, set: (v: K) => void, opts: Record<K, string>, disabled = false) => (
    <div>
      <p class="label" id={id}>
        {label}
      </p>
      <div class="seg" role="group" aria-labelledby={id}>
        {(Object.keys(opts) as K[]).map((k) => (
          <button key={k} type="button" aria-pressed={value === k} onClick={() => set(k)} disabled={busy || disabled}>
            {opts[k]}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div class="space-y-5">
      {items.length === 0 ? (
        <Dropzone locale={locale} accept={ACCEPT} multiple paste toolId={toolId} onFiles={addFiles} title={L.dropTitle} />
      ) : (
        <>
          <p class="hint">{L.orderHint}</p>
          <SortableFileList
            items={items.map((it) => ({
              id: it.id,
              name: it.checked.file.name,
              size: it.checked.file.size,
              thumb: it.thumb,
              meta: it.checked.width && it.checked.height ? `${it.checked.width}×${it.checked.height}` : undefined,
            }))}
            locale={locale}
            disabled={busy}
            onMove={(from, to) => setItems((prev) => moveItem(prev, from, to))}
            onRemove={remove}
          />
          {items.length < LIMITS.maxFiles && (
            <Dropzone
              locale={locale}
              accept={ACCEPT}
              multiple
              compact
              paste
              maxFiles={LIMITS.maxFiles - items.length}
              onFiles={addFiles}
              title={L.add}
              disabled={busy}
            />
          )}

          <div class="grid gap-4 sm:grid-cols-3">
            {seg('i2p-size', L.size, size, setSize, L.sizes)}
            {seg('i2p-orient', L.orientation, orientation, setOrientation, L.orientations, size === 'fit')}
            {seg('i2p-margin', L.margin, margin, setMargin, L.margins)}
          </div>
          {size === 'fit' && <p class="hint">{L.fitNote}</p>}
        </>
      )}

      <ErrorMessage messages={errors} />

      {items.length > 0 && (
        <div class="space-y-3">
          <button type="button" class="btn-primary w-full sm:w-auto" disabled={busy} onClick={run}>
            <Icon name="image-pdf" />
            {busy ? ui.processing : L.convert}
          </button>
          {busy && <ProgressBar value={progress} label={stage} />}
          <p class="hint">{P.privacy}</p>
        </div>
      )}
    </div>
  );
}
