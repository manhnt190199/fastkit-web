import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { FileKind } from '@/tools/registry';
import type { CheckedFile } from '@/lib/security/validate-files';
import { LIMITS } from '@/config/limits';
import { Dropzone } from '@/ui/Dropzone';
import { FileList, moveItem } from '@/ui/FileList';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t, fmt } from '@/i18n';
import { decodeImage, type OutputType } from '@/lib/image/decode';
import { nextId } from '@/lib/image/batch';
import { QualityField, Seg, useStoredOptions, useWebpSupport } from '@/lib/image/controls';
import { ctx2d, downscale, makeCanvas, release, toBlob } from '@/lib/image-kit/canvas';
import { CheckField, ColorInput, PreviewCanvas, RangeField, ResultCard, useBlobResult } from '@/lib/image-kit/ui';
import { mergeLayout, sanitize, type Align, type Direction, type MergeOptions } from './logic';

const ACCEPT: FileKind[] = ['jpeg', 'png', 'webp', 'gif', 'bmp', 'avif'];

const T = {
  vi: {
    drop: 'Thả từ 2 ảnh trở lên để ghép',
    list: 'Thứ tự ảnh ({n})',
    reading: 'Đang đọc ảnh…',
    direction: 'Kiểu ghép',
    horizontal: 'Hàng ngang',
    vertical: 'Hàng dọc',
    grid: 'Lưới',
    cols: 'Số cột',
    spacing: 'Khoảng cách giữa ảnh',
    outer: 'Chừa khoảng cách ở mép ngoài',
    matchH: 'Đưa về cùng chiều cao (theo ảnh thấp nhất)',
    matchW: 'Đưa về cùng chiều rộng (theo ảnh hẹp nhất)',
    align: 'Căn ảnh',
    start: 'Đầu',
    center: 'Giữa',
    end: 'Cuối',
    background: 'Nền',
    transparent: 'Trong suốt',
    color: 'Màu',
    bgColor: 'Màu nền',
    format: 'Định dạng',
    merge: 'Ghép ảnh',
    progress: 'Đang ghép {i}/{n}',
    preview: 'Xem trước ảnh ghép',
    size: 'Kích thước ảnh ghép: {w} × {h} px',
    limited: 'Ảnh ghép quá lớn nên được thu nhỏ để vừa giới hạn của trình duyệt.',
    need2: 'Cần ít nhất 2 ảnh.',
    name: 'anh-ghep',
    clear: 'Bỏ tất cả',
  },
  en: {
    drop: 'Drop 2 or more images to combine',
    list: 'Image order ({n})',
    reading: 'Reading images…',
    direction: 'Layout',
    horizontal: 'Side by side',
    vertical: 'Stacked',
    grid: 'Grid',
    cols: 'Columns',
    spacing: 'Spacing between images',
    outer: 'Add spacing around the edges',
    matchH: 'Make all the same height (smallest one)',
    matchW: 'Make all the same width (narrowest one)',
    align: 'Alignment',
    start: 'Start',
    center: 'Center',
    end: 'End',
    background: 'Background',
    transparent: 'Transparent',
    color: 'Color',
    bgColor: 'Background color',
    format: 'Format',
    merge: 'Combine images',
    progress: 'Combining {i}/{n}',
    preview: 'Combined image preview',
    size: 'Combined size: {w} × {h} px',
    limited: 'The result is too large, so it is scaled down to fit browser limits.',
    need2: 'Add at least 2 images.',
    name: 'combined-image',
    clear: 'Remove all',
  },
} as const;

interface Entry {
  id: string;
  cf: CheckedFile;
  w: number;
  h: number;
  small: ImageBitmap;
  thumb: string;
}

const TYPE: Record<MergeOptions['format'], OutputType> = { png: 'image/png', jpeg: 'image/jpeg', webp: 'image/webp' };

function drawMerged(ctx: CanvasRenderingContext2D, o: MergeOptions, W: number, H: number) {
  if (o.background === 'color' || o.format === 'jpeg') {
    ctx.fillStyle = o.bgColor;
    ctx.fillRect(0, 0, W, H);
  }
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const webpOk = useWebpSupport() !== false;
  const [opts, set] = useStoredOptions('merge-images:opts', sanitize);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [reading, setReading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const { result, set: setResult, clear } = useBlobResult();
  const live = useRef<Entry[]>([]);
  live.current = entries;
  useEffect(
    () => () =>
      live.current.forEach((e) => {
        e.small.close();
        URL.revokeObjectURL(e.thumb);
      }),
    [],
  );

  const format = opts.format === 'webp' && !webpOk ? 'png' : opts.format;
  const o = { ...opts, format };

  const add = async (files: CheckedFile[]) => {
    setReading(true);
    setError(null);
    clear();
    const errs: string[] = [];
    const room = LIMITS.maxFiles - entries.length;
    const added: Entry[] = [];
    for (const cf of files.slice(0, Math.max(0, room))) {
      try {
        const full = await decodeImage(cf.file, cf.kind);
        const w = full.width;
        const h = full.height;
        let small: ImageBitmap;
        try {
          small = await downscale(full, 600);
        } finally {
          full.close();
        }
        added.push({ id: nextId(), cf, w, h, small, thumb: URL.createObjectURL(cf.file) });
      } catch (e) {
        errs.push(describeError(e, ui, cf.file.name));
      }
    }
    if (files.length > room) errs.push(fmt(ui.errors.tooMany, { max: LIMITS.maxFiles }));
    setEntries((prev) => [...prev, ...added]);
    setError(errs.length ? errs.join(' ') : null);
    setReading(false);
  };

  const removeAt = (i: number) => {
    const e = entries[i];
    if (e) {
      e.small.close();
      URL.revokeObjectURL(e.thumb);
    }
    setEntries(entries.filter((_, k) => k !== i));
    clear();
  };
  const clearAll = () => {
    entries.forEach((e) => {
      e.small.close();
      URL.revokeObjectURL(e.thumb);
    });
    setEntries([]);
    clear();
    setError(null);
  };

  const layout = mergeLayout(
    entries.map((e) => ({ w: e.w, h: e.h })),
    o,
  );

  const renderPreview = () => {
    if (!entries.length) return null;
    const k = Math.min(1, 1000 / Math.max(layout.width, layout.height));
    const c = makeCanvas(layout.width * k, layout.height * k);
    const ctx = ctx2d(c);
    drawMerged(ctx, o, c.width, c.height);
    entries.forEach((e, i) => {
      const r = layout.rects[i];
      if (r) ctx.drawImage(e.small, r.x * k, r.y * k, r.w * k, r.h * k);
    });
    return c;
  };

  const merge = async () => {
    if (entries.length < 2) return;
    setBusy(true);
    setError(null);
    clear();
    setProgress(0);
    let c: HTMLCanvasElement | null = null;
    try {
      c = makeCanvas(layout.width, layout.height);
      const ctx = ctx2d(c);
      drawMerged(ctx, o, c.width, c.height);
      for (let i = 0; i < entries.length; i++) {
        const e = entries[i]!;
        const r = layout.rects[i]!;
        const bmp = await decodeImage(e.cf.file, e.cf.kind);
        try {
          ctx.drawImage(bmp, r.x, r.y, r.w, r.h);
        } finally {
          bmp.close();
        }
        setProgress((i + 1) / (entries.length + 1));
      }
      const type = TYPE[format];
      const blob = await toBlob(c, type, opts.quality);
      setResult({ blob, name: `${L.name}.${format === 'jpeg' ? 'jpg' : format}`, w: c.width, h: c.height });
    } catch (e) {
      setError(describeError(e, ui));
    } finally {
      release(c);
      setBusy(false);
    }
  };

  const dirLabel = o.direction === 'horizontal' ? L.matchH : L.matchW;

  return (
    <div class="space-y-6">
      {entries.length === 0 ? (
        <Dropzone locale={locale} accept={ACCEPT} multiple onFiles={add} toolId={toolId} paste title={L.drop} disabled={reading} />
      ) : (
        <section class="space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="text-lg font-semibold">{fmt(L.list, { n: entries.length })}</h2>
            <button type="button" class="btn-ghost btn-sm" onClick={clearAll} disabled={busy}>
              <Icon name="trash" size={16} />
              {L.clear}
            </button>
          </div>
          <FileList
            locale={locale}
            items={entries.map((e) => ({ id: e.id, name: e.cf.file.name, size: e.cf.file.size, thumb: e.thumb, meta: `${e.w}×${e.h}` }))}
            onMove={busy ? undefined : (a, b) => (setEntries(moveItem(entries, a, b)), clear())}
            onRemove={busy ? undefined : removeAt}
          />
          {entries.length < LIMITS.maxFiles && !busy && (
            <Dropzone locale={locale} accept={ACCEPT} multiple maxFiles={LIMITS.maxFiles - entries.length} onFiles={add} compact paste />
          )}
        </section>
      )}
      {reading && (
        <p class="hint" aria-live="polite">
          {L.reading}
        </p>
      )}

      {entries.length > 0 && (
        <div class="card space-y-3 p-3 sm:p-4">
          <PreviewCanvas label={L.preview} deps={[entries, layout.width, layout.height, JSON.stringify(o)]} render={renderPreview} maxHeight={420} />
          <p class="text-muted text-center text-sm">{fmt(L.size, { w: layout.width, h: layout.height })}</p>
          {layout.scale < 1 && <p class="alert-warning">{L.limited}</p>}
        </div>
      )}

      <div class="card space-y-5 p-4 sm:p-5">
        <Seg<Direction>
          label={L.direction}
          value={o.direction}
          options={[
            { value: 'horizontal', label: L.horizontal },
            { value: 'vertical', label: L.vertical },
            { value: 'grid', label: L.grid },
          ]}
          onChange={(direction) => (set({ direction }), clear())}
        />
        {o.direction === 'grid' && (
          <RangeField label={L.cols} value={o.cols} min={1} max={10} onChange={(cols) => (set({ cols }), clear())} />
        )}
        <CheckField label={dirLabel} checked={o.match} onChange={(match) => (set({ match }), clear())} />
        <Seg<Align>
          label={L.align}
          value={o.align}
          options={[
            { value: 'start', label: L.start },
            { value: 'center', label: L.center },
            { value: 'end', label: L.end },
          ]}
          onChange={(align) => (set({ align }), clear())}
        />
        <RangeField label={L.spacing} value={o.spacing} min={0} max={200} unit=" px" onChange={(spacing) => (set({ spacing }), clear())} />
        <CheckField label={L.outer} checked={o.outer} onChange={(outer) => (set({ outer }), clear())} />
        <div class="flex flex-wrap items-end gap-4">
          <Seg<'transparent' | 'color'>
            label={L.background}
            value={o.background}
            options={[
              { value: 'color', label: L.color },
              { value: 'transparent', label: L.transparent, disabled: format === 'jpeg' },
            ]}
            onChange={(background) => (set({ background }), clear())}
          />
          {(o.background === 'color' || format === 'jpeg') && (
            <ColorInput label={L.bgColor} value={o.bgColor} onChange={(bgColor) => (set({ bgColor }), clear())} />
          )}
        </div>
        <Seg<MergeOptions['format']>
          label={L.format}
          value={format}
          options={[
            { value: 'jpeg', label: 'JPG' },
            { value: 'png', label: 'PNG' },
            { value: 'webp', label: 'WebP', disabled: !webpOk },
          ]}
          onChange={(f) => (set({ format: f }), clear())}
        />
        {format !== 'png' && <QualityField locale={locale} value={o.quality} onChange={(quality) => set({ quality })} />}
      </div>

      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn-primary" onClick={merge} disabled={busy || reading || entries.length < 2}>
          <Icon name="merge" />
          {busy ? ui.processing : L.merge}
        </button>
      </div>
      {entries.length === 1 && <p class="hint">{L.need2}</p>}
      {busy && <ProgressBar value={progress} label={fmt(L.progress, { i: Math.ceil(progress * entries.length), n: entries.length })} />}
      <ErrorMessage messages={error} />
      <ResultCard locale={locale} result={result} />
    </div>
  );
}
