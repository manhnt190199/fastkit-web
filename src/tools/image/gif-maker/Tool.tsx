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
import { decodeImage } from '@/lib/image/decode';
import { nextId } from '@/lib/image/batch';
import { Seg, useStoredOptions } from '@/lib/image/controls';
import { runWorker } from '@/lib/worker-client';
import { ctx2d, drawDownscaled, makeCanvas, release } from '@/lib/image-kit/canvas';
import { ColorInput, RangeField, ResultCard, useBlobResult } from '@/lib/image-kit/ui';
import { encodeGif, gifSize, placeFrame, sanitize, SIZES, type GifOptions } from './logic';

const ACCEPT: FileKind[] = ['jpeg', 'png', 'webp', 'gif', 'bmp', 'avif'];

const T = {
  vi: {
    drop: 'Thả từ 2 ảnh trở lên để làm GIF',
    list: 'Khung hình ({n}) — đổi thứ tự bằng nút lên/xuống',
    clear: 'Bỏ tất cả',
    size: 'Cạnh dài GIF',
    aspect: 'Tỉ lệ khung',
    first: 'Theo ảnh đầu tiên',
    square: 'Vuông',
    fit: 'Ảnh khác tỉ lệ',
    contain: 'Giữ trọn ảnh (thêm nền)',
    cover: 'Lấp đầy (cắt bớt)',
    bgColor: 'Màu nền',
    delay: 'Thời gian mỗi khung',
    loops: 'Số lần phát',
    forever: 'Lặp mãi',
    times: '{n} lần',
    make: 'Tạo GIF',
    reading: 'Đang chuẩn bị khung {i}/{n}…',
    encoding: 'Đang mã hoá GIF…',
    need2: 'Cần ít nhất 2 ảnh.',
    note: 'GIF chỉ có tối đa 256 màu mỗi khung nên ảnh chụp nhiều màu có thể bị lấm tấm. GIF đầu vào chỉ lấy khung đầu tiên.',
    fps: '≈ {fps} khung/giây',
  },
  en: {
    drop: 'Drop 2 or more images to make a GIF',
    list: 'Frames ({n}) — reorder with the up/down buttons',
    clear: 'Remove all',
    size: 'GIF long edge',
    aspect: 'Frame shape',
    first: 'Match first image',
    square: 'Square',
    fit: 'Images with other shapes',
    contain: 'Keep whole image (add background)',
    cover: 'Fill (crop)',
    bgColor: 'Background color',
    delay: 'Time per frame',
    loops: 'Play count',
    forever: 'Loop forever',
    times: '{n} times',
    make: 'Create GIF',
    reading: 'Preparing frame {i}/{n}…',
    encoding: 'Encoding GIF…',
    need2: 'Add at least 2 images.',
    note: 'GIF frames are limited to 256 colors, so colorful photos may look grainy. Animated GIF inputs use their first frame only.',
    fps: '≈ {fps} frames per second',
  },
} as const;

interface Entry {
  id: string;
  cf: CheckedFile;
  thumb: string;
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const [opts, setOpts] = useStoredOptions('gif-maker:opts', sanitize);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [label, setLabel] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { result, set: setResult, clear } = useBlobResult();
  const live = useRef<Entry[]>([]);
  const abort = useRef<AbortController | null>(null);
  live.current = entries;
  useEffect(
    () => () => {
      abort.current?.abort();
      live.current.forEach((e) => URL.revokeObjectURL(e.thumb));
    },
    [],
  );
  const set = (p: Partial<GifOptions>) => {
    setOpts(p);
    clear();
  };

  const add = (files: CheckedFile[]) => {
    const room = LIMITS.maxFiles - entries.length;
    setEntries((prev) => [...prev, ...files.slice(0, Math.max(0, room)).map((cf) => ({ id: nextId(), cf, thumb: URL.createObjectURL(cf.file) }))]);
    setError(files.length > room ? fmt(ui.errors.tooMany, { max: LIMITS.maxFiles }) : null);
    clear();
  };
  const removeAt = (i: number) => {
    const e = entries[i];
    if (e) URL.revokeObjectURL(e.thumb);
    setEntries(entries.filter((_, k) => k !== i));
    clear();
  };
  const clearAll = () => {
    entries.forEach((e) => URL.revokeObjectURL(e.thumb));
    setEntries([]);
    clear();
    setError(null);
  };

  const make = async () => {
    if (entries.length < 2) return;
    setBusy(true);
    setError(null);
    clear();
    setProgress(0);
    const ac = new AbortController();
    abort.current = ac;
    const frames: ArrayBuffer[] = [];
    let size = { w: opts.size, h: opts.size };
    const n = entries.length;
    try {
      for (let i = 0; i < n; i++) {
        if (ac.signal.aborted) return;
        setLabel(fmt(L.reading, { i: i + 1, n }));
        const e = entries[i]!;
        const bmp = await decodeImage(e.cf.file, e.cf.kind);
        try {
          if (i === 0) size = gifSize(opts, bmp.width, bmp.height);
          const c = makeCanvas(size.w, size.h);
          try {
            const ctx = ctx2d(c, { willReadFrequently: true });
            ctx.fillStyle = opts.bgColor;
            ctx.fillRect(0, 0, size.w, size.h);
            const r = placeFrame(bmp.width, bmp.height, size.w, size.h, opts.fit);
            if (opts.fit === 'contain') drawDownscaled(ctx, bmp, r.x, r.y, r.w, r.h);
            else ctx.drawImage(bmp, r.x, r.y, r.w, r.h);
            frames.push(ctx.getImageData(0, 0, size.w, size.h).data.buffer as ArrayBuffer);
          } finally {
            release(c);
          }
        } finally {
          bmp.close();
        }
        setProgress(((i + 1) / n) * 0.4);
      }
      setLabel(L.encoding);
      let bytes: ArrayBuffer;
      try {
        const r = await runWorker<{ bytes: ArrayBuffer }>(
          () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
          { frames, w: size.w, h: size.h, delay: opts.delay, loops: opts.loops },
          frames,
          { signal: ac.signal, onProgress: (v) => setProgress(0.4 + v * 0.6) },
        );
        bytes = r.bytes;
      } catch (err) {
        if ((err as { code?: string }).code !== 'unsupported') throw err;
        const out = encodeGif(frames.map((b) => new Uint8Array(b)), size.w, size.h, opts.delay, opts.loops);
        bytes = out.buffer.slice(out.byteOffset, out.byteOffset + out.byteLength) as ArrayBuffer;
      }
      setResult({ blob: new Blob([bytes], { type: 'image/gif' }), name: 'anh-dong.gif', w: size.w, h: size.h });
    } catch (err) {
      if (!ac.signal.aborted) setError(describeError(err, ui));
    } finally {
      abort.current = null;
      setBusy(false);
    }
  };

  return (
    <div class="space-y-6">
      {entries.length === 0 ? (
        <Dropzone locale={locale} accept={ACCEPT} multiple onFiles={add} toolId={toolId} paste title={L.drop} />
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
            items={entries.map((e) => ({
              id: e.id,
              name: e.cf.file.name,
              size: e.cf.file.size,
              thumb: e.thumb,
              meta: e.cf.width && e.cf.height ? `${e.cf.width}×${e.cf.height}` : undefined,
            }))}
            onMove={busy ? undefined : (a, b) => (setEntries(moveItem(entries, a, b)), clear())}
            onRemove={busy ? undefined : removeAt}
          />
          {entries.length < LIMITS.maxFiles && !busy && (
            <Dropzone locale={locale} accept={ACCEPT} multiple maxFiles={LIMITS.maxFiles - entries.length} onFiles={add} compact paste />
          )}
        </section>
      )}

      <div class="card space-y-5 p-4 sm:p-5">
        <Seg<number> label={L.size} value={opts.size} options={SIZES.map((s) => ({ value: s, label: `${s} px` }))} onChange={(size) => set({ size })} />
        <Seg<GifOptions['aspect']>
          label={L.aspect}
          value={opts.aspect}
          options={[
            { value: 'first', label: L.first },
            { value: 'square', label: L.square },
          ]}
          onChange={(aspect) => set({ aspect })}
        />
        <div class="flex flex-wrap items-end gap-4">
          <Seg<GifOptions['fit']>
            label={L.fit}
            value={opts.fit}
            options={[
              { value: 'contain', label: L.contain },
              { value: 'cover', label: L.cover },
            ]}
            onChange={(fit) => set({ fit })}
          />
          {opts.fit === 'contain' && <ColorInput label={L.bgColor} value={opts.bgColor} onChange={(bgColor) => set({ bgColor })} />}
        </div>
        <RangeField
          label={L.delay}
          value={opts.delay}
          min={20}
          max={3000}
          step={10}
          display={(v) => `${(v / 1000).toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-US', { maximumFractionDigits: 2 })} s`}
          onChange={(delay) => set({ delay })}
          hint={fmt(L.fps, { fps: Math.round((1000 / opts.delay) * 10) / 10 })}
        />
        <Seg<number>
          label={L.loops}
          value={opts.loops}
          options={[0, 1, 2, 3, 5].map((n) => ({ value: n, label: n === 0 ? L.forever : fmt(L.times, { n }) }))}
          onChange={(loops) => set({ loops })}
        />
        <p class="hint">{L.note}</p>
      </div>

      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn-primary" onClick={make} disabled={busy || entries.length < 2}>
          <Icon name="im-gif" />
          {busy ? ui.processing : L.make}
        </button>
        {busy && (
          <button type="button" class="btn-secondary" onClick={() => abort.current?.abort()}>
            {ui.cancel}
          </button>
        )}
      </div>
      {entries.length === 1 && <p class="hint">{L.need2}</p>}
      {busy && <ProgressBar value={progress} label={label} />}
      <ErrorMessage messages={error} />
      <ResultCard locale={locale} result={result} checker={false} />
    </div>
  );
}
