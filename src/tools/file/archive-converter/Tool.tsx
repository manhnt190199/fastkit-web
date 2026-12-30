/**
 * Đổi định dạng file nén: RAR / 7Z / TAR / TAR.GZ / TAR.BZ2 / TAR.XZ / GZ / ZIP → ZIP hoặc TAR.GZ.
 * Đọc bằng libarchive (WebAssembly) và ghi lại bằng fflate + bộ ghi TAR riêng — tất cả trong Worker, từng file một.
 * Không tạo được RAR/7Z (định dạng đóng / không có bộ ghi trên trình duyệt).
 */
import { useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { ARCHIVE_KINDS } from '@/tools/registry';
import { Dropzone } from '@/ui/Dropzone';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { Icon } from '@/ui/Icon';
import { formatBytes } from '@/lib/format';
import { fmt } from '@/i18n';
import { KIND_LABEL } from '@/lib/security/magic-bytes';
import { useArchive } from '@/lib/archive/useArchive';
import { archiveErrorCode, describeArchiveError } from '@/lib/archive/strings';
import { ARCHIVE_LIMITS } from '@/lib/archive/limits';
import { ResultCard } from '@/lib/pdf/ResultCard';
import { ArchiveBar, FILE_T, PasswordField, totalSize } from '../shared';
import { defaultOutput, LEVELS, outputName, type OutFormat } from './logic';

const T = {
  vi: {
    dropTitle: 'Kéo thả file RAR, 7Z, TAR.GZ hoặc ZIP vào đây',
    to: 'Chuyển sang',
    zipHint: 'ZIP mở được ngay trên Windows, macOS, điện thoại mà không cần cài thêm phần mềm.',
    tgzHint: 'TAR.GZ phổ biến trên Linux / máy chủ; giữ nguyên cấu trúc thư mục.',
    level: 'Mức nén',
    levels: { fast: 'Nhanh', normal: 'Cân bằng', max: 'Nhỏ nhất' },
    levelHint: 'Ảnh, video, file nén sẵn được lưu nguyên (nén lại không nhỏ hơn).',
    from: 'Định dạng gốc: {kind}',
    convert: 'Chuyển đổi',
    converting: 'Đang chuyển đổi…',
    summary: '{count} file → {name} · {size}',
    noRar: 'Công cụ không tạo được file RAR/7Z (định dạng độc quyền / chưa có bộ ghi trên trình duyệt), chỉ đọc được.',
  },
  en: {
    dropTitle: 'Drop a RAR, 7Z, TAR.GZ or ZIP file here',
    to: 'Convert to',
    zipHint: 'ZIP opens out of the box on Windows, macOS and phones — no extra software needed.',
    tgzHint: 'TAR.GZ is common on Linux / servers and keeps the folder structure.',
    level: 'Compression',
    levels: { fast: 'Fast', normal: 'Balanced', max: 'Smallest' },
    levelHint: 'Images, videos and already-compressed files are stored as-is (recompressing them doesn’t help).',
    from: 'Original format: {kind}',
    convert: 'Convert',
    converting: 'Converting…',
    summary: '{count} files → {name} · {size}',
    noRar: 'The tool can’t create RAR/7Z files (proprietary / no browser encoder); it can only read them.',
  },
} as const;

export default function Tool({ toolId, locale, variant }: ToolProps) {
  const L = T[locale];
  const F = FILE_T[locale];
  const { opened, opening, error: openError, open, clear, ensureSession, alive } = useArchive(locale);
  const [format, setFormat] = useState<OutFormat>(defaultOutput(variant, null));
  const [level, setLevel] = useState(6);
  const [password, setPassword] = useState('');
  const [needPw, setNeedPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ blob: Blob; name: string; count: number } | null>(null);
  const pwRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    clear();
    setResult(null);
    setError(null);
    setPassword('');
    setNeedPw(false);
  };

  const onFiles: typeof open = async (files) => {
    reset();
    const kind = files[0]?.kind ?? null;
    setFormat(defaultOutput(variant, kind));
    await open(files);
  };

  const run = async () => {
    if (!opened) return;
    setBusy(true);
    setError(null);
    setProgress(undefined);
    try {
      const s = await ensureSession();
      const blob = await s.pack({ indices: null, password: password || null, format, level }, setProgress);
      if (alive.current) setResult({ blob, name: outputName(opened.file.name, format), count: opened.info.entries.length });
    } catch (e) {
      if (!alive.current) return;
      const code = archiveErrorCode(e);
      if (code === 'needPassword' || code === 'badPassword') {
        setNeedPw(true);
        setTimeout(() => pwRef.current?.focus(), 0);
      }
      setError(describeArchiveError(e, locale, opened.file.name));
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
        summary={fmt(L.summary, { count: result.count, name: result.name, size: formatBytes(result.blob.size, locale) })}
        onReset={reset}
      />
    );
  }

  if (!opened) {
    return (
      <div class="space-y-4">
        <Dropzone locale={locale} accept={ARCHIVE_KINDS} toolId={toolId} onFiles={onFiles} title={L.dropTitle} disabled={opening} />
        {opening && <ProgressBar label={F.reading} />}
        <ErrorMessage messages={openError} />
        <p class="hint">{L.noRar}</p>
        <p class="hint">{F.privacy}</p>
      </div>
    );
  }

  const { info } = opened;
  const { size } = totalSize(info);
  const showPw = info.encrypted || needPw;

  return (
    <div class="space-y-5">
      <ArchiveBar locale={locale} file={opened.file} info={info} maxEntries={ARCHIVE_LIMITS.maxEntries} onChange={reset} disabled={busy} />
      <p class="text-muted text-sm">{fmt(L.from, { kind: KIND_LABEL[opened.kind] })}</p>

      <fieldset class="space-y-2">
        <legend class="label">{L.to}</legend>
        <div class="seg" role="group" aria-label={L.to}>
          {(['zip', 'tgz'] as const).map((f) => (
            <button key={f} type="button" aria-pressed={format === f} onClick={() => setFormat(f)}>
              {f === 'zip' ? 'ZIP' : 'TAR.GZ'}
            </button>
          ))}
        </div>
        <p class="hint">{format === 'zip' ? L.zipHint : L.tgzHint}</p>
      </fieldset>

      <fieldset class="space-y-2">
        <legend class="label">{L.level}</legend>
        <div class="seg" role="group" aria-label={L.level}>
          {LEVELS.map((l) => (
            <button key={l.value} type="button" aria-pressed={level === l.value} onClick={() => setLevel(l.value)}>
              {L.levels[l.key]}
            </button>
          ))}
        </div>
        <p class="hint">{L.levelHint}</p>
      </fieldset>

      {showPw && (
        <div class="space-y-2">
          {info.encrypted && <p class="alert-info">{F.encrypted}</p>}
          <PasswordField locale={locale} id="convert-pw" value={password} onInput={setPassword} inputRef={pwRef} />
        </div>
      )}

      <div class="space-y-3">
        <button
          type="button"
          class="btn-primary w-full sm:w-auto"
          disabled={busy || info.entries.length === 0 || size > ARCHIVE_LIMITS.maxUnzippedBytes}
          onClick={run}
        >
          <Icon name="fl-convert" />
          {busy ? L.converting : `${L.convert} → ${format === 'zip' ? 'ZIP' : 'TAR.GZ'}`}
        </button>
        {size > ARCHIVE_LIMITS.maxUnzippedBytes && (
          <p class="alert-warning">{describeArchiveError({ code: 'tooBig' }, locale, opened.file.name)}</p>
        )}
        <div aria-live="polite">{busy && <ProgressBar value={progress} label={L.converting} />}</div>
        <ErrorMessage messages={error} />
      </div>
      <p class="hint">{F.privacy}</p>
    </div>
  );
}
