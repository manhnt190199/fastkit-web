/**
 * Khung dùng chung cho công cụ ảnh hàng loạt (nén, đổi định dạng, HEIC → JPG, đổi kích thước):
 * Vùng thả file → danh sách ảnh → tuỳ chọn (do công cụ truyền vào) → nút xử lý → tiến độ → kết quả
 * (thumbnail, kích thước cũ → mới, dung lượng cũ → mới, % giảm) → tải từng ảnh hoặc .zip.
 * Mọi object URL (thumbnail, kết quả) được thu hồi khi bỏ ảnh, chạy lại, làm lại hoặc rời trang.
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { FileKind, Locale } from '@/tools/registry';
import type { CheckedFile } from '@/lib/security/validate-files';
import { LIMITS } from '@/config/limits';
import { Dropzone } from '@/ui/Dropzone';
import { FileList } from '@/ui/FileList';
import { ProgressBar } from '@/ui/ProgressBar';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { downloadBlob } from '@/lib/download';
import { makeZip } from '@/lib/zip';
import { formatBytes, percentSaved } from '@/lib/format';
import { t, fmt } from '@/i18n';
import { processImage, nextId } from './batch';
import { shouldKeepOriginal, type RenderSpec } from './plan';

const S = {
  vi: {
    selected: 'Ảnh đã chọn ({count}/{max})',
    clearAll: 'Bỏ tất cả',
    progress: 'Đang xử lý {i}/{n}: {name}',
    summary: 'Đã xử lý {ok}/{n} ảnh · Tổng dung lượng {before} → {after}',
    kept: 'Giữ nguyên bản gốc (bản mới không nhỏ hơn)',
    keptShort: 'Giữ nguyên',
    larger: 'Lớn hơn bản gốc',
    downloadOne: 'Tải {name}',
    zipping: 'Đang đóng gói…',
    cancelled: 'Đã dừng. Các ảnh xử lý xong vẫn tải về được.',
    redo: 'Bạn có thể đổi tuỳ chọn rồi bấm xử lý lại.',
    preview: 'Xem trước {name}',
  },
  en: {
    selected: 'Selected images ({count}/{max})',
    clearAll: 'Remove all',
    progress: 'Processing {i}/{n}: {name}',
    summary: 'Processed {ok}/{n} images · Total size {before} → {after}',
    kept: 'Original kept (the new file was not smaller)',
    keptShort: 'Kept original',
    larger: 'Larger than original',
    downloadOne: 'Download {name}',
    zipping: 'Zipping…',
    cancelled: 'Stopped. Finished images can still be downloaded.',
    redo: 'You can change the options and run it again.',
    preview: 'Preview of {name}',
  },
} as const;

export interface PlanInput {
  kind: FileKind;
  name: string;
  width: number;
  height: number;
  size: number;
}

export interface PlanOutput {
  spec: RenderSpec;
  filename: string;
  /** Nén ảnh: bản mới không nhỏ hơn → giữ bản gốc. */
  keepIfLarger?: boolean;
}

interface Entry {
  id: string;
  cf: CheckedFile;
  thumb?: string;
}

interface Result {
  id: string;
  name: string;
  blob?: Blob;
  url?: string;
  srcW: number;
  srcH: number;
  outW: number;
  outH: number;
  srcSize: number;
  outSize: number;
  kept: boolean;
  error?: string;
}

interface Props {
  locale: Locale;
  toolId: string;
  accept: FileKind[];
  /** Tiêu đề vùng thả file. */
  dropTitle?: string;
  /** Khối tuỳ chọn của công cụ. */
  children?: ComponentChildren;
  /** Thông báo tuỳ theo loại file đã chọn (VD gợi ý cho PNG). */
  notice?: (kinds: FileKind[]) => ComponentChildren;
  plan: (src: PlanInput) => PlanOutput;
  /** Decode riêng cho một số file (VD SVG phóng to). Trả null → dùng decodeImage. */
  decode?: (f: CheckedFile) => (() => Promise<ImageBitmap>) | null;
  startLabel: string;
  zipName: string;
  /** Ghi chú hiển thị khi đang xử lý (VD tải bộ giải mã HEIC). */
  busyHint?: string;
  /** Tuỳ chọn chưa hợp lệ → khoá nút xử lý. */
  blocked?: boolean;
  onFilesChange?: (files: CheckedFile[]) => void;
}

const THUMB_KINDS: FileKind[] = ['jpeg', 'png', 'webp', 'gif', 'bmp', 'avif', 'svg'];

export function BatchImageTool(props: Props) {
  const { locale, toolId, accept, plan, startLabel, zipName } = props;
  const ui = t(locale).ui;
  const L = S[locale];
  const [entries, setEntries] = useState<Entry[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [label, setLabel] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [zipping, setZipping] = useState(false);
  const abort = useRef<AbortController | null>(null);
  // Mọi object URL đang sống → thu hồi khi unmount.
  const urls = useRef(new Set<string>());

  const mkUrl = (b: Blob) => {
    const u = URL.createObjectURL(b);
    urls.current.add(u);
    return u;
  };
  const freeUrl = (u?: string) => {
    if (u && urls.current.delete(u)) URL.revokeObjectURL(u);
  };

  useEffect(
    () => () => {
      abort.current?.abort();
      urls.current.forEach((u) => URL.revokeObjectURL(u));
      urls.current.clear();
    },
    [],
  );

  useEffect(() => props.onFilesChange?.(entries.map((e) => e.cf)), [entries]);

  const clearResults = () => {
    results.forEach((r) => freeUrl(r.url));
    setResults([]);
    setNote(null);
  };

  const addFiles = (files: CheckedFile[]) => {
    const room = LIMITS.maxFiles - entries.length;
    const add = files.slice(0, Math.max(0, room)).map((cf) => ({
      id: nextId(),
      cf,
      thumb: THUMB_KINDS.includes(cf.kind) ? mkUrl(cf.file) : undefined,
    }));
    setEntries((prev) => [...prev, ...add]);
    setError(files.length > room ? fmt(ui.errors.tooMany, { max: LIMITS.maxFiles }) : null);
  };

  const removeAt = (i: number) => {
    const e = entries[i];
    freeUrl(e?.thumb);
    setEntries(entries.filter((_, k) => k !== i));
  };

  const reset = () => {
    abort.current?.abort();
    entries.forEach((e) => freeUrl(e.thumb));
    clearResults();
    setEntries([]);
    setError(null);
  };

  const run = async () => {
    if (!entries.length || running) return;
    clearResults();
    setError(null);
    setRunning(true);
    setProgress(0);
    const ac = new AbortController();
    abort.current = ac;
    const out: Result[] = [];
    const n = entries.length;
    for (let i = 0; i < n; i++) {
      if (ac.signal.aborted) break;
      const { id, cf } = entries[i]!;
      const name = cf.file.name || 'image';
      setLabel(fmt(L.progress, { i: i + 1, n, name }));
      let planned: PlanOutput | null = null;
      try {
        const custom = props.decode?.(cf) ?? undefined;
        const r = await processImage(
          cf.file,
          cf.kind,
          (w, h) => {
            planned = plan({ kind: cf.kind, name, width: w, height: h, size: cf.file.size });
            return planned.spec;
          },
          { signal: ac.signal, decode: custom, onProgress: (v) => setProgress((i + v) / n) },
        );
        const p = planned as PlanOutput | null;
        if (!p) throw new Error('plan');
        const resized = r.spec.outW !== r.srcW || r.spec.outH !== r.srcH;
        const kept =
          !!p.keepIfLarger &&
          shouldKeepOriginal({
            srcKind: cf.kind,
            outType: r.spec.type,
            srcBytes: cf.file.size,
            outBytes: r.blob.size,
            resized,
          });
        const blob = kept ? cf.file : r.blob;
        out.push({
          id,
          name: kept ? name : p.filename,
          blob,
          url: mkUrl(blob),
          srcW: r.srcW,
          srcH: r.srcH,
          outW: kept ? r.srcW : r.spec.outW,
          outH: kept ? r.srcH : r.spec.outH,
          srcSize: cf.file.size,
          outSize: blob.size,
          kept,
        });
      } catch (e) {
        if (ac.signal.aborted) break;
        out.push({
          id,
          name,
          srcW: cf.width ?? 0,
          srcH: cf.height ?? 0,
          outW: 0,
          outH: 0,
          srcSize: cf.file.size,
          outSize: 0,
          kept: false,
          error: describeError(e, ui, name),
        });
      }
      setResults([...out]);
      setProgress((i + 1) / n);
    }
    setNote(ac.signal.aborted ? L.cancelled : L.redo);
    setRunning(false);
    abort.current = null;
  };

  const downloadAll = async () => {
    const ok = results.filter((r) => r.blob);
    if (!ok.length) return;
    setZipping(true);
    try {
      const zip = await makeZip(ok.map((r) => ({ name: r.name, blob: r.blob! })));
      downloadBlob(zip, zipName);
    } catch (e) {
      setError(describeError(e, ui));
    } finally {
      setZipping(false);
    }
  };

  const okResults = results.filter((r) => r.blob);
  const totalBefore = okResults.reduce((s, r) => s + r.srcSize, 0);
  const totalAfter = okResults.reduce((s, r) => s + r.outSize, 0);
  const room = LIMITS.maxFiles - entries.length;

  return (
    <div class="space-y-6">
      {entries.length === 0 ? (
        <Dropzone
          locale={locale}
          accept={accept}
          multiple
          maxFiles={LIMITS.maxFiles}
          onFiles={addFiles}
          toolId={toolId}
          paste
          title={props.dropTitle}
        />
      ) : (
        <section
          class="space-y-3"
          aria-label={fmt(L.selected, { count: entries.length, max: LIMITS.maxFiles })}
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="text-lg font-semibold">
              {fmt(L.selected, { count: entries.length, max: LIMITS.maxFiles })}
            </h2>
            <button type="button" class="btn-ghost btn-sm" onClick={reset} disabled={running}>
              <Icon name="trash" size={16} />
              {L.clearAll}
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
            onRemove={running ? undefined : removeAt}
          />
          {room > 0 && !running && (
            <Dropzone
              locale={locale}
              accept={accept}
              multiple
              maxFiles={room}
              onFiles={addFiles}
              compact
              paste
            />
          )}
        </section>
      )}

      {props.notice?.(entries.map((e) => e.cf.kind))}

      {props.children && <div class="card space-y-5 p-4 sm:p-5">{props.children}</div>}

      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          class="btn-primary"
          onClick={run}
          disabled={!entries.length || running || props.blocked}
        >
          {running ? ui.processing : startLabel}
        </button>
        {running && (
          <button type="button" class="btn-secondary" onClick={() => abort.current?.abort()}>
            {ui.cancel}
          </button>
        )}
      </div>

      {running && (
        <div class="space-y-2">
          <ProgressBar value={progress} label={label} />
          {props.busyHint && <p class="hint">{props.busyHint}</p>}
        </div>
      )}

      <ErrorMessage messages={error} />

      <div aria-live="polite" class="space-y-4">
        {results.length > 0 && !running && (
          <div class="alert-success">
            <Icon name="check" class="mt-0.5 shrink-0" />
            <p>
              {fmt(L.summary, {
                ok: okResults.length,
                n: results.length,
                before: formatBytes(totalBefore, locale),
                after: formatBytes(totalAfter, locale),
              })}
              {totalBefore > 0 && totalAfter < totalBefore
                ? ` (${fmt(ui.saved, { pct: percentSaved(totalBefore, totalAfter) })})`
                : ''}
            </p>
          </div>
        )}
        {results.length > 0 && (
          <ul class="space-y-2">
            {results.map((r) => (
              <ResultRow key={r.id} r={r} locale={locale} />
            ))}
          </ul>
        )}
        {results.length > 0 && !running && (
          <div class="flex flex-wrap gap-2">
            {okResults.length > 1 && (
              <button type="button" class="btn-primary" onClick={downloadAll} disabled={zipping}>
                <Icon name="download" />
                {zipping ? L.zipping : ui.downloadAll}
              </button>
            )}
            {okResults.length === 1 && (
              <button
                type="button"
                class="btn-primary"
                onClick={() => downloadBlob(okResults[0]!.blob!, okResults[0]!.name)}
              >
                <Icon name="download" />
                {ui.download}
              </button>
            )}
            <button type="button" class="btn-secondary" onClick={reset}>
              <Icon name="refresh" />
              {ui.reset}
            </button>
          </div>
        )}
        {note && !running && results.length > 0 && <p class="hint">{note}</p>}
      </div>
    </div>
  );
}

function ResultRow({ r, locale }: { r: Result; locale: Locale }) {
  const ui = t(locale).ui;
  const L = S[locale];
  if (r.error) {
    return (
      <li class="card flex items-start gap-3 p-3">
        <Icon name="alert" class="text-error mt-0.5 shrink-0" />
        <div class="min-w-0">
          <p class="truncate font-semibold">{r.name}</p>
          <p class="text-error text-sm break-words">{r.error}</p>
        </div>
      </li>
    );
  }
  const larger = !r.kept && r.outSize > r.srcSize;
  const tw = 64;
  const th = r.outW && r.outH ? Math.max(1, Math.round((tw * r.outH) / r.outW)) : tw;
  return (
    <li class="card flex flex-wrap items-center gap-3 p-2 pr-2 sm:flex-nowrap">
      {r.url && (
        <img
          src={r.url}
          alt={fmt(L.preview, { name: r.name })}
          width={tw}
          height={th}
          loading="lazy"
          class="checker h-16 w-16 shrink-0 rounded-lg object-contain"
        />
      )}
      <div class="min-w-0 flex-1">
        <p class="truncate font-semibold" title={r.name}>
          {r.name}
        </p>
        <p class="text-muted text-sm">
          {r.srcW}×{r.srcH} → {r.outW}×{r.outH} px
        </p>
        <p class="text-sm">
          <span class="text-muted">
            {formatBytes(r.srcSize, locale)} → {formatBytes(r.outSize, locale)}
          </span>{' '}
          {r.kept ? (
            <span class="text-muted font-semibold" title={L.kept}>
              · {L.keptShort}
            </span>
          ) : larger ? (
            <span class="text-warning font-semibold">· {L.larger}</span>
          ) : (
            <span class="text-success font-semibold">
              · {fmt(ui.saved, { pct: percentSaved(r.srcSize, r.outSize) })}
            </span>
          )}
        </p>
      </div>
      <button
        type="button"
        class="btn-secondary btn-sm"
        onClick={() => r.blob && downloadBlob(r.blob, r.name)}
        aria-label={fmt(L.downloadOne, { name: r.name })}
      >
        <Icon name="download" size={16} />
        {ui.download}
      </button>
    </li>
  );
}
