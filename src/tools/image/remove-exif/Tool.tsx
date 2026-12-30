import { Fragment } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import type { FileKind } from '@/tools/registry';
import type { CheckedFile } from '@/lib/security/validate-files';
import { LIMITS } from '@/config/limits';
import { Dropzone } from '@/ui/Dropzone';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t, fmt } from '@/i18n';
import { formatBytes } from '@/lib/format';
import { downloadBlob } from '@/lib/download';
import { makeZip } from '@/lib/zip';
import { withSuffix } from '@/lib/security/filename';
import { readMetadata, stripMetadata, type ImageMeta, type MetaKind } from '@/lib/image/exif';
import { canvasToBlob, decodeImage, drawToCanvas, type OutputType } from '@/lib/image/decode';
import { nextId } from '@/lib/image/batch';
import { Seg, useWebpSupport } from '@/lib/image/controls';
import { describeMeta, isClean } from './logic';

const ACCEPT: FileKind[] = ['jpeg', 'png', 'webp'];

const T = {
  vi: {
    found: 'Thông tin tìm thấy',
    none: 'Không thấy thông tin cá nhân nào trong ảnh này.',
    gpsWarn: 'Ảnh có vị trí GPS — ai có file này đều biết nơi chụp.',
    readError: 'Không đọc được cấu trúc file “{name}”.',
    mode: 'Hướng xoay của ảnh',
    keepOri: 'Giữ hướng xoay (khuyên dùng)',
    bake: 'Xoay thật rồi xoá hết',
    keepHint:
      'Không mã hoá lại ảnh — chất lượng giữ nguyên 100%. Chỉ giữ lại một thẻ “hướng xoay” để ảnh chụp dọc không bị nằm ngang.',
    bakeHint:
      'Với ảnh có hướng xoay: xoay điểm ảnh cho đúng rồi lưu lại (mã hoá lại, chất lượng 95%) — không còn bất kỳ metadata nào. Ảnh không có hướng xoay vẫn được xoá không mất chất lượng.',
    start: 'Xoá thông tin',
    progress: 'Đang xử lý {i}/{n}: {name}',
    clean: 'Đã xoá — kiểm tra lại không còn thông tin cá nhân',
    reencoded: 'đã xoay và lưu lại',
    lossless: 'không mã hoá lại',
    suffix: '-xoa-exif',
    zip: 'anh-da-xoa-exif.zip',
    clearAll: 'Bỏ tất cả',
    downloadOne: 'Tải {name}',
    zipping: 'Đang đóng gói…',
    selected: 'Ảnh đã chọn ({count}/{max})',
    thumbAlt: 'Ảnh {name}',
  },
  en: {
    found: 'What we found',
    none: 'No personal information found in this image.',
    gpsWarn: 'This photo has a GPS location — anyone with the file can see where it was taken.',
    readError: 'Could not read the structure of “{name}”.',
    mode: 'Image orientation',
    keepOri: 'Keep orientation (recommended)',
    bake: 'Rotate pixels, then strip everything',
    keepHint:
      'The image is not re-encoded — quality stays 100% identical. Only a single “orientation” tag is kept so portrait shots don’t turn sideways.',
    bakeHint:
      'For images with an orientation tag: the pixels are rotated and saved again (re-encoded at 95% quality), leaving no metadata at all. Images without one are still cleaned losslessly.',
    start: 'Remove metadata',
    progress: 'Processing {i}/{n}: {name}',
    clean: 'Removed — re-checked, no personal data left',
    reencoded: 'rotated and re-saved',
    lossless: 'not re-encoded',
    suffix: '-no-exif',
    zip: 'images-no-exif.zip',
    clearAll: 'Remove all',
    downloadOne: 'Download {name}',
    zipping: 'Zipping…',
    selected: 'Selected images ({count}/{max})',
    thumbAlt: 'Image {name}',
  },
} as const;

const MIME: Record<MetaKind, OutputType> = { jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

interface Entry {
  id: string;
  cf: CheckedFile;
  thumb: string;
  meta?: ImageMeta;
  readError?: string;
}

interface Result {
  id: string;
  name: string;
  blob?: Blob;
  before: number;
  after: number;
  clean: boolean;
  reencoded: boolean;
  error?: string;
}

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const ui = t(locale).ui;
  const webpOk = useWebpSupport();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [mode, setMode] = useState<'keep' | 'bake'>('keep');
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [label, setLabel] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [zipping, setZipping] = useState(false);
  const urls = useRef(new Set<string>());

  useEffect(
    () => () => {
      urls.current.forEach((u) => URL.revokeObjectURL(u));
      urls.current.clear();
    },
    [],
  );

  const addFiles = async (files: CheckedFile[]) => {
    const room = LIMITS.maxFiles - entries.length;
    setError(files.length > room ? fmt(ui.errors.tooMany, { max: LIMITS.maxFiles }) : null);
    const add: Entry[] = [];
    for (const cf of files.slice(0, Math.max(0, room))) {
      const thumb = URL.createObjectURL(cf.file);
      urls.current.add(thumb);
      const e: Entry = { id: nextId(), cf, thumb };
      try {
        // Đọc metadata ngay để người dùng thấy ảnh đang chứa gì trước khi xoá.
        e.meta = readMetadata(new Uint8Array(await cf.file.arrayBuffer()), cf.kind as MetaKind);
      } catch {
        e.readError = fmt(L.readError, { name: cf.file.name });
      }
      add.push(e);
    }
    setEntries((prev) => [...prev, ...add]);
    setResults([]);
  };

  const removeAt = (id: string) => {
    const e = entries.find((x) => x.id === id);
    if (e && urls.current.delete(e.thumb)) URL.revokeObjectURL(e.thumb);
    setEntries(entries.filter((x) => x.id !== id));
    setResults([]);
  };

  const reset = () => {
    urls.current.forEach((u) => URL.revokeObjectURL(u));
    urls.current.clear();
    setEntries([]);
    setResults([]);
    setError(null);
  };

  /** "Xoay thật": decode (trình duyệt tự áp dụng Orientation) rồi mã hoá lại — canvas không ghi metadata. */
  const bakeRotate = async (cf: CheckedFile): Promise<Blob> => {
    const kind = cf.kind as MetaKind;
    const type: OutputType = kind === 'webp' && webpOk === false ? 'image/jpeg' : MIME[kind];
    const bmp = await decodeImage(cf.file, cf.kind);
    try {
      const c = drawToCanvas(bmp, bmp.width, bmp.height, type === 'image/jpeg' ? '#ffffff' : undefined);
      const blob = await canvasToBlob(c, type, type === 'image/png' ? undefined : 0.95);
      c.width = 0;
      c.height = 0;
      return blob;
    } finally {
      bmp.close();
    }
  };

  const run = async () => {
    if (!entries.length || running) return;
    setRunning(true);
    setResults([]);
    const out: Result[] = [];
    const n = entries.length;
    for (let i = 0; i < n; i++) {
      const e = entries[i]!;
      const name = e.cf.file.name || 'image';
      const kind = e.cf.kind as MetaKind;
      setLabel(fmt(L.progress, { i: i + 1, n, name }));
      try {
        const bytes = new Uint8Array(await e.cf.file.arrayBuffer());
        const orientation = e.meta?.orientation ?? 1;
        let blob: Blob;
        let reencoded = false;
        if (mode === 'bake' && orientation !== 1) {
          blob = await bakeRotate(e.cf);
          reencoded = true;
        } else {
          const stripped = stripMetadata(bytes, kind, { keepOrientation: true });
          blob = new Blob([stripped as BlobPart], { type: MIME[kind] });
        }
        // Kiểm tra lại kết quả: đọc metadata của file mới
        const outKind: MetaKind =
          blob.type === 'image/jpeg' ? 'jpeg' : blob.type === 'image/png' ? 'png' : 'webp';
        const check = readMetadata(new Uint8Array(await blob.arrayBuffer()), outKind);
        const ext = outKind === 'jpeg' ? (/\.jpe?g$/i.test(name) ? name.split('.').pop()! : 'jpg') : outKind;
        out.push({
          id: e.id,
          name: withSuffix(name, L.suffix, ext),
          blob,
          before: e.cf.file.size,
          after: blob.size,
          clean: isClean(check),
          reencoded,
        });
      } catch (err) {
        out.push({
          id: e.id,
          name,
          before: e.cf.file.size,
          after: 0,
          clean: false,
          reencoded: false,
          error: describeError(err, ui, name),
        });
      }
      setResults([...out]);
      setProgress((i + 1) / n);
    }
    setRunning(false);
  };

  const downloadAll = async () => {
    const ok = results.filter((r) => r.blob);
    setZipping(true);
    try {
      downloadBlob(await makeZip(ok.map((r) => ({ name: r.name, blob: r.blob! }))), L.zip);
    } catch (e) {
      setError(describeError(e, ui));
    } finally {
      setZipping(false);
    }
  };

  const anyOrientation = entries.some((e) => (e.meta?.orientation ?? 1) !== 1);
  const okResults = results.filter((r) => r.blob);
  const room = LIMITS.maxFiles - entries.length;

  return (
    <div class="space-y-6">
      {entries.length === 0 ? (
        <Dropzone locale={locale} accept={ACCEPT} multiple onFiles={addFiles} toolId={toolId} paste />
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
          <ul class="space-y-3">
            {entries.map((e) => (
              <MetaCard
                key={e.id}
                e={e}
                locale={locale}
                onRemove={running ? undefined : () => removeAt(e.id)}
              />
            ))}
          </ul>
          {room > 0 && !running && (
            <Dropzone
              locale={locale}
              accept={ACCEPT}
              multiple
              maxFiles={room}
              onFiles={addFiles}
              compact
              paste
            />
          )}
        </section>
      )}

      {anyOrientation && (
        <div class="card space-y-3 p-4 sm:p-5">
          <Seg<'keep' | 'bake'>
            label={L.mode}
            value={mode}
            options={[
              { value: 'keep', label: L.keepOri },
              { value: 'bake', label: L.bake },
            ]}
            onChange={setMode}
            hint={mode === 'keep' ? L.keepHint : L.bakeHint}
          />
        </div>
      )}

      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn-primary" onClick={run} disabled={!entries.length || running}>
          <Icon name="shield" />
          {running ? ui.processing : L.start}
        </button>
      </div>

      {running && <ProgressBar value={progress} label={label} />}
      <ErrorMessage messages={error} />

      <div aria-live="polite" class="space-y-3">
        {results.length > 0 && (
          <ul class="space-y-2">
            {results.map((r) => (
              <li key={r.id} class="card flex flex-wrap items-center gap-3 p-3 sm:flex-nowrap">
                <Icon
                  name={r.error ? 'alert' : r.clean ? 'check' : 'info'}
                  class={`shrink-0 ${r.error ? 'text-error' : r.clean ? 'text-success' : 'text-warning'}`}
                />
                <div class="min-w-0 flex-1">
                  <p class="truncate font-semibold" title={r.name}>
                    {r.name}
                  </p>
                  {r.error ? (
                    <p class="text-error text-sm">{r.error}</p>
                  ) : (
                    <p class="text-muted text-sm">
                      {formatBytes(r.before, locale)} → {formatBytes(r.after, locale)} ·{' '}
                      {r.reencoded ? L.reencoded : L.lossless}
                      {r.clean && <span class="text-success font-semibold"> · {L.clean}</span>}
                    </p>
                  )}
                </div>
                {r.blob && (
                  <button
                    type="button"
                    class="btn-secondary btn-sm"
                    onClick={() => downloadBlob(r.blob!, r.name)}
                    aria-label={fmt(L.downloadOne, { name: r.name })}
                  >
                    <Icon name="download" size={16} />
                    {ui.download}
                  </button>
                )}
              </li>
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
      </div>
    </div>
  );
}

function MetaCard({ e, locale, onRemove }: { e: Entry; locale: 'vi' | 'en'; onRemove?: () => void }) {
  const L = T[locale];
  const ui = t(locale).ui;
  const findings = e.meta ? describeMeta(e.meta, locale) : [];
  const hasGps = findings.some((f) => f.level === 'gps');
  const w = e.cf.width ?? 64;
  const h = e.cf.height ?? 64;
  return (
    <li class="card space-y-3 p-3">
      <div class="flex items-center gap-3">
        <img
          src={e.thumb}
          alt={fmt(L.thumbAlt, { name: e.cf.file.name })}
          width={64}
          height={Math.max(1, Math.round((64 * h) / w))}
          loading="lazy"
          class="h-16 w-16 shrink-0 rounded-lg object-cover"
        />
        <div class="min-w-0 flex-1">
          <p class="truncate font-semibold" title={e.cf.file.name}>
            {e.cf.file.name}
          </p>
          <p class="text-muted text-sm">
            {formatBytes(e.cf.file.size, locale)}
            {e.cf.width && e.cf.height ? ` · ${e.cf.width}×${e.cf.height}` : ''}
          </p>
        </div>
        {onRemove && (
          <button
            type="button"
            class="btn-icon"
            onClick={onRemove}
            aria-label={`${ui.remove}: ${e.cf.file.name}`}
          >
            <Icon name="x" />
          </button>
        )}
      </div>
      {e.readError ? (
        <p class="text-error text-sm">{e.readError}</p>
      ) : findings.length === 0 ? (
        <p class="text-success flex items-center gap-2 text-sm">
          <Icon name="check" size={16} />
          {L.none}
        </p>
      ) : (
        <div class="space-y-2">
          {hasGps && (
            <p class="alert-warning">
              <Icon name="alert" class="mt-0.5 shrink-0" />
              <span>{L.gpsWarn}</span>
            </p>
          )}
          <p class="text-sm font-semibold">{L.found}</p>
          <dl class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
            {findings.map((f) => (
              <Fragment key={f.label}>
                <dt class={f.level === 'gps' ? 'text-warning font-semibold' : 'text-muted'}>{f.label}</dt>
                <dd class={`min-w-0 break-words ${f.level === 'gps' ? 'font-mono font-semibold' : ''}`}>
                  {f.value ?? '✓'}
                </dd>
              </Fragment>
            ))}
          </dl>
        </div>
      )}
    </li>
  );
}
