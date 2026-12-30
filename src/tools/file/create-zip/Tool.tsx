/**
 * Nén nhiều file (mọi loại) hoặc cả thư mục thành một file ZIP. Nén trong Worker bằng fflate, từng file một.
 * Không tải file lên đâu; giới hạn số file và tổng dung lượng để không làm treo trình duyệt.
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { AnyFileDropzone } from '@/ui/Dropzone';
import { FileList, type FileItem } from '@/ui/FileList';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { Icon } from '@/ui/Icon';
import { formatBytes } from '@/lib/format';
import { fmt, t } from '@/i18n';
import { LIMITS } from '@/config/limits';
import { runWorker } from '@/lib/worker-client';
import { describeError } from '@/ui/errors';
import { validateAnyFiles, type AnyFile } from '@/lib/security/validate-files';
import { safePath } from '@/lib/archive/paths';
import { ResultCard } from '@/lib/pdf/ResultCard';
import { FILE_T } from '../shared';
import { CREATE_ZIP_MAX_FILES, savedPercent, suggestName, ZIP_LEVELS, zipFileName } from './logic';
import type { ZipInput } from './worker';

const T = {
  vi: {
    dropTitle: 'Kéo thả các file cần nén vào đây',
    types: 'mọi loại file',
    addFiles: 'Thêm file',
    addFolder: 'Chọn cả thư mục',
    folderHint: 'Chọn thư mục sẽ giữ nguyên cấu trúc thư mục con trong file ZIP. Thư mục rỗng không được giữ lại.',
    clearAll: 'Xoá hết',
    name: 'Tên file ZIP',
    fallback: 'nen-file',
    level: 'Mức nén',
    levels: { store: 'Không nén', fast: 'Nhanh', normal: 'Cân bằng', max: 'Nhỏ nhất' },
    levelHint:
      'Ảnh, video, PDF, file Office đã được nén sẵn nên được lưu nguyên — ZIP chủ yếu giúp gom file, không làm chúng nhỏ đi nhiều.',
    total: '{count} file · tổng {size}',
    more: 'và {count} file khác',
    create: 'Tạo file ZIP',
    creating: 'Đang nén…',
    summary: '{name} · {size} ({count} file)',
    saved: 'Nhỏ hơn {pct}% so với tổng dung lượng gốc.',
    notSaved: 'Gần như không giảm dung lượng (các file đã được nén sẵn).',
  },
  en: {
    dropTitle: 'Drop the files to zip here',
    types: 'any file type',
    addFiles: 'Add files',
    addFolder: 'Choose a folder',
    folderHint: 'Choosing a folder keeps its subfolder structure inside the ZIP. Empty folders are not kept.',
    clearAll: 'Remove all',
    name: 'ZIP file name',
    fallback: 'archive',
    level: 'Compression',
    levels: { store: 'None', fast: 'Fast', normal: 'Balanced', max: 'Smallest' },
    levelHint:
      'Images, videos, PDFs and Office files are already compressed, so they are stored as-is — ZIP mainly bundles them rather than shrinking them.',
    total: '{count} files · {size} in total',
    more: 'and {count} more files',
    create: 'Create ZIP',
    creating: 'Compressing…',
    summary: '{name} · {size} ({count} files)',
    saved: '{pct}% smaller than the original total.',
    notSaved: 'Barely any size reduction (the files were already compressed).',
  },
} as const;

/** Số dòng tối đa hiển thị trong danh sách file (vẫn nén đủ mọi file). */
const SHOW = 100;

export default function Tool({ locale }: ToolProps) {
  const L = T[locale];
  const F = FILE_T[locale];
  const ui = t(locale).ui;
  const [files, setFiles] = useState<(AnyFile & { id: string })[]>([]);
  const [name, setName] = useState('');
  const [nameTouched, setNameTouched] = useState(false);
  const [level, setLevel] = useState(6);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [folderErrors, setFolderErrors] = useState<string[]>([]);
  const [result, setResult] = useState<{ blob: Blob; name: string; count: number; original: number } | null>(null);
  const folderInput = useRef<HTMLInputElement>(null);
  const seq = useRef(0);
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );

  // Thuộc tính chọn thư mục không có trong kiểu JSX chuẩn → gán qua DOM.
  useEffect(() => {
    folderInput.current?.setAttribute('webkitdirectory', '');
  });

  const totalBytes = useMemo(() => files.reduce((a, f) => a + f.file.size, 0), [files]);
  const remainingFiles = CREATE_ZIP_MAX_FILES - files.length;
  const remainingBytes = LIMITS.maxTotalBytes - totalBytes;

  const add = (list: AnyFile[]) => {
    setResult(null);
    const next = [...files, ...list.map((f) => ({ ...f, id: String(++seq.current) }))];
    setFiles(next);
    if (!nameTouched) setName(suggestName(next.map((f) => f.path), L.fallback));
  };

  const onFolder = async (list: File[]) => {
    const res = await validateAnyFiles(list, { locale, maxFiles: remainingFiles, maxTotalBytes: remainingBytes }, ui);
    setFolderErrors(res.errors);
    if (res.ok.length) add(res.ok);
  };

  const reset = () => {
    setFiles([]);
    setResult(null);
    setError(null);
    setFolderErrors([]);
    setName('');
    setNameTouched(false);
  };

  const create = async () => {
    if (!files.length) return;
    setBusy(true);
    setError(null);
    setProgress(0);
    try {
      const input: ZipInput = { files: files.map((f) => ({ file: f.file, path: f.path })), level };
      const blob = await runWorker<Blob>(
        () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
        input,
        [],
        { onProgress: setProgress, timeoutMs: LIMITS.workerTimeoutMs * 3 },
      );
      if (alive.current)
        setResult({ blob, name: zipFileName(name || L.fallback, L.fallback), count: files.length, original: totalBytes });
    } catch (e) {
      if (alive.current) setError(describeError(e, ui));
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  if (result) {
    const pct = savedPercent(result.original, result.blob.size);
    return (
      <ResultCard
        locale={locale}
        blob={result.blob}
        filename={result.name}
        summary={fmt(L.summary, { name: result.name, size: formatBytes(result.blob.size, locale), count: result.count })}
        onReset={reset}
      >
        <p class="text-muted text-sm">{pct >= 3 ? fmt(L.saved, { pct }) : L.notSaved}</p>
      </ResultCard>
    );
  }

  const folderPicker = (
    <>
      <button type="button" class="btn-secondary" onClick={() => folderInput.current?.click()} disabled={busy || remainingFiles <= 0}>
        <Icon name="plus" />
        {L.addFolder}
      </button>
      <input
        ref={folderInput}
        type="file"
        class="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        multiple
        onChange={(e) => {
          const el = e.currentTarget;
          const list = Array.from(el.files ?? []);
          el.value = '';
          void onFolder(list);
        }}
      />
    </>
  );

  if (!files.length) {
    return (
      <div class="space-y-4">
        <AnyFileDropzone
          locale={locale}
          multiple
          maxFiles={CREATE_ZIP_MAX_FILES}
          typesLabel={L.types}
          onFiles={add}
          title={L.dropTitle}
        />
        <div class="flex flex-wrap items-center gap-2">{folderPicker}</div>
        <p class="hint">{L.folderHint}</p>
        <ErrorMessage messages={folderErrors} />
        <p class="hint">{F.privacy}</p>
      </div>
    );
  }

  const items: FileItem[] = files.slice(0, SHOW).map((f) => ({ id: f.id, name: safePath(f.path), size: f.file.size }));

  return (
    <div class="space-y-5">
      <div class="space-y-3">
        <p class="font-semibold" aria-live="polite">
          {fmt(L.total, { count: files.length, size: formatBytes(totalBytes, locale) })}
        </p>
        <FileList items={items} locale={locale} onRemove={(i) => setFiles((prev) => prev.filter((_, j) => j !== i))} />
        {files.length > SHOW && <p class="text-muted text-sm">{fmt(L.more, { count: files.length - SHOW })}</p>}
        <div class="flex flex-wrap items-start gap-2">
          {remainingFiles > 0 && remainingBytes > 0 && (
            <AnyFileDropzone
              locale={locale}
              multiple
              compact
              maxFiles={remainingFiles}
              maxTotalBytes={remainingBytes}
              typesLabel={L.types}
              onFiles={add}
              title={L.addFiles}
              disabled={busy}
            />
          )}
          {folderPicker}
          <button type="button" class="btn-ghost" onClick={reset} disabled={busy}>
            <Icon name="trash" />
            {L.clearAll}
          </button>
        </div>
        <ErrorMessage messages={folderErrors} />
      </div>

      <div class="max-w-sm space-y-1.5">
        <label class="label" for="zip-name">
          {L.name}
        </label>
        <div class="flex items-center gap-2">
          <input
            id="zip-name"
            class="field"
            type="text"
            autoComplete="off"
            spellcheck={false}
            maxLength={150}
            value={name}
            onInput={(e) => {
              setNameTouched(true);
              setName(e.currentTarget.value);
            }}
          />
          <span class="text-muted shrink-0">.zip</span>
        </div>
      </div>

      <fieldset class="space-y-2">
        <legend class="label">{L.level}</legend>
        <div class="seg" role="group" aria-label={L.level}>
          {ZIP_LEVELS.map((l) => (
            <button key={l.value} type="button" aria-pressed={level === l.value} onClick={() => setLevel(l.value)}>
              {L.levels[l.key]}
            </button>
          ))}
        </div>
        <p class="hint">{L.levelHint}</p>
      </fieldset>

      <div class="space-y-3">
        <button type="button" class="btn-primary w-full sm:w-auto" onClick={create} disabled={busy}>
          <Icon name="fl-zip" />
          {busy ? L.creating : L.create}
        </button>
        <div aria-live="polite">{busy && <ProgressBar value={progress} label={L.creating} />}</div>
        <ErrorMessage messages={error} />
      </div>
      <p class="hint">{F.privacy}</p>
    </div>
  );
}
