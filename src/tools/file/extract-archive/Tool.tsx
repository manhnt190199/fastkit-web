/**
 * Giải nén ZIP / RAR / 7Z / TAR / TAR.GZ / TAR.BZ2 / TAR.XZ / GZ ngay trên trình duyệt (libarchive WebAssembly trong Worker).
 * Mở file chỉ đọc danh sách; dữ liệu chỉ được giải nén khi người dùng tải từng file hoặc tải gói .zip.
 * File giải nén KHÔNG BAO GIỜ được hiển thị/chạy trong trang: chỉ tải về dưới dạng application/octet-stream.
 */
import { useMemo, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { ARCHIVE_KINDS } from '@/tools/registry';
import { Dropzone } from '@/ui/Dropzone';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { Icon } from '@/ui/Icon';
import { downloadBlob } from '@/lib/download';
import { formatBytes } from '@/lib/format';
import { fmt } from '@/i18n';
import { useArchive } from '@/lib/archive/useArchive';
import { archiveErrorCode, describeArchiveError } from '@/lib/archive/strings';
import { ARCHIVE_LIMITS } from '@/lib/archive/limits';
import { buildTree, singleRoot, stripArchiveExt, type TreeDir } from '@/lib/archive/names';
import { baseName } from '@/lib/archive/paths';
import type { ArchiveSession } from '@/lib/archive/client';
import type { EntryInfo } from '@/lib/archive/protocol';
import { ArchiveBar, FILE_T, PasswordField } from '../shared';

const T = {
  vi: {
    dropTitle: 'Kéo thả file ZIP, RAR, 7Z, TAR.GZ vào đây',
    files: 'Nội dung file nén',
    selectAll: 'Chọn tất cả',
    selectNone: 'Bỏ chọn',
    downloadAll: 'Tải tất cả (.zip)',
    downloadSelected: 'Tải {count} file đã chọn (.zip)',
    downloadOne: 'Tải về',
    selectFolder: 'Chọn cả thư mục',
    expand: 'Mở / thu gọn thư mục',
    folderMeta: '{count} file',
    showMore: 'Hiện thêm {count} file',
    filter: 'Tìm file',
    filterPh: 'Gõ tên file để lọc…',
    noMatch: 'Không có file nào khớp.',
    matchesCapped: 'Hiện {shown}/{count} kết quả đầu tiên.',
    extracting: 'Đang giải nén…',
    packing: 'Đang đóng gói .zip…',
    zipSuffix: '-giai-nen',
    locked: 'Có mật khẩu',
    unknownSize: 'chưa rõ',
    safety: 'Tên file trong file nén đã được làm sạch (bỏ “../”, ổ đĩa, ký tự lạ) trước khi hiển thị và tải về.',
  },
  en: {
    dropTitle: 'Drop a ZIP, RAR, 7Z or TAR.GZ file here',
    files: 'Archive contents',
    selectAll: 'Select all',
    selectNone: 'Clear selection',
    downloadAll: 'Download all (.zip)',
    downloadSelected: 'Download {count} selected (.zip)',
    downloadOne: 'Download',
    selectFolder: 'Select whole folder',
    expand: 'Expand / collapse folder',
    folderMeta: '{count} files',
    showMore: 'Show {count} more files',
    filter: 'Find a file',
    filterPh: 'Type a file name to filter…',
    noMatch: 'No files match.',
    matchesCapped: 'Showing the first {shown} of {count} matches.',
    extracting: 'Extracting…',
    packing: 'Building .zip…',
    zipSuffix: '-extracted',
    locked: 'Password-protected',
    unknownSize: 'unknown',
    safety: 'File names inside the archive are sanitised (no “../”, drive letters or odd characters) before display and download.',
  },
} as const;

/** Số file tối đa hiển thị trong một thư mục trước khi bấm "Hiện thêm". */
const PAGE = 200;
const MAX_MATCHES = 500;

export default function Tool({ toolId, locale }: ToolProps) {
  const L = T[locale];
  const F = FILE_T[locale];
  const { opened, opening, error: openError, open, clear, ensureSession, alive } = useArchive(locale);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [password, setPassword] = useState('');
  const [needPw, setNeedPw] = useState(false);
  const [busy, setBusy] = useState<'one' | 'zip' | null>(null);
  const [progress, setProgress] = useState<number | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('');
  const [toggled, setToggled] = useState<Set<string>>(new Set());
  const [expandedLists, setExpandedLists] = useState<Set<string>>(new Set());
  const pwRef = useRef<HTMLInputElement>(null);

  const info = opened?.info ?? null;
  const tree = useMemo(() => (info ? singleRoot(buildTree(info.entries)) : null), [info]);
  const bigTree = (info?.entries.length ?? 0) > 300;

  const reset = () => {
    clear();
    setSelected(new Set());
    setPassword('');
    setNeedPw(false);
    setError(null);
    setFilter('');
    setToggled(new Set());
    setExpandedLists(new Set());
  };

  const onFiles: typeof open = async (files) => {
    reset();
    await open(files);
  };

  const run = async (kind: 'one' | 'zip', task: (s: ArchiveSession) => Promise<void>) => {
    if (!opened) return;
    setBusy(kind);
    setError(null);
    setProgress(undefined);
    try {
      await task(await ensureSession());
    } catch (e) {
      if (!alive.current) return;
      const code = archiveErrorCode(e);
      if (code === 'needPassword' || code === 'badPassword') {
        setNeedPw(true);
        setTimeout(() => pwRef.current?.focus(), 0);
      }
      setError(describeArchiveError(e, locale, opened.file.name));
    } finally {
      if (alive.current) setBusy(null);
    }
  };

  const downloadOne = (e: EntryInfo) =>
    run('one', async (s) => {
      const [f] = await s.extract([e.index], password || null, setProgress);
      if (!f) throw new Error('missing entry');
      downloadBlob(new Blob([f.data as BlobPart], { type: 'application/octet-stream' }), baseName(e.path));
    });

  const downloadZip = () =>
    run('zip', async (s) => {
      const indices = selected.size ? [...selected] : null;
      const blob = await s.pack({ indices, password: password || null, format: 'zip', level: 6 }, setProgress);
      if (opened) downloadBlob(blob, `${stripArchiveExt(opened.file.name)}${L.zipSuffix}.zip`);
    });

  const toggleSel = (indices: number[], on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      for (const i of indices) {
        if (on) next.add(i);
        else next.delete(i);
      }
      return next;
    });

  const flip = (set: Set<string>, key: string) => {
    const n = new Set(set);
    if (n.has(key)) n.delete(key);
    else n.add(key);
    return n;
  };

  if (!opened || !info || !tree) {
    return (
      <div class="space-y-4">
        <Dropzone locale={locale} accept={ARCHIVE_KINDS} toolId={toolId} onFiles={onFiles} title={L.dropTitle} disabled={opening} />
        {opening && <ProgressBar label={F.reading} />}
        <ErrorMessage messages={openError} />
        <p class="hint">{F.privacy}</p>
      </div>
    );
  }

  const fileRow = (e: EntryInfo, name: string) => {
    return (
      <li key={e.index} class="flex items-center gap-2">
        <label class="check min-w-0 flex-1">
          <input
            type="checkbox"
            checked={selected.has(e.index)}
            onChange={(ev) => toggleSel([e.index], ev.currentTarget.checked)}
          />
          <span class="truncate" title={e.path}>
            {name}
          </span>
        </label>
        {e.encrypted && <Icon name="lock" size={16} class="text-muted shrink-0" label={L.locked} />}
        <span class="text-muted shrink-0 text-sm tabular-nums">
          {e.size >= 0 ? formatBytes(e.size, locale) : L.unknownSize}
        </span>
        <button
          type="button"
          class="btn-icon shrink-0"
          onClick={() => downloadOne(e)}
          disabled={busy !== null}
          aria-label={`${L.downloadOne}: ${name}`}
          title={L.downloadOne}
        >
          <Icon name="download" />
        </button>
      </li>
    );
  };

  const renderDir = (d: TreeDir, depth: number) => {
    const open = (depth < 1 || !bigTree) !== toggled.has(d.path);
    const allSel = d.indices.length > 0 && d.indices.every((i) => selected.has(i));
    const showAll = expandedLists.has(d.path);
    const files = showAll ? d.files : d.files.slice(0, PAGE);
    const children = (
      <ul class={depth >= 0 ? 'border-line ml-3 space-y-0.5 border-l pl-3' : 'space-y-0.5'}>
        {d.dirs.map((c) => renderDir(c, depth + 1))}
        {files.map((e) => fileRow(e, e.path.split('/').pop() ?? e.path))}
        {d.files.length > files.length && (
          <li>
            <button type="button" class="btn-ghost btn-sm" onClick={() => setExpandedLists((s) => flip(s, d.path))}>
              {fmt(L.showMore, { count: d.files.length - files.length })}
            </button>
          </li>
        )}
      </ul>
    );
    if (depth < 0) return children;
    return (
      <li key={`d:${d.path}`}>
        <div class="flex items-center gap-1">
          <button
            type="button"
            class="btn-icon shrink-0"
            aria-expanded={open}
            aria-label={`${L.expand}: ${d.name}`}
            onClick={() => setToggled((s) => flip(s, d.path))}
          >
            <Icon name={open ? 'chevron-down' : 'chevron'} size={16} />
          </button>
          <label class="check min-w-0 flex-1">
            <input
              type="checkbox"
              checked={allSel}
              onChange={(ev) => toggleSel(d.indices, ev.currentTarget.checked)}
              aria-label={`${L.selectFolder}: ${d.name}`}
            />
            <span class="truncate font-semibold" title={d.path}>
              {d.name}/
            </span>
          </label>
          <span class="text-muted shrink-0 text-sm">
            {fmt(L.folderMeta, { count: d.count })} · {formatBytes(d.size, locale)}
          </span>
        </div>
        {open && children}
      </li>
    );
  };

  const q = filter.trim().toLowerCase();
  const matches = q ? info.entries.filter((e) => e.path.toLowerCase().includes(q)) : [];
  const showPw = info.encrypted || needPw;
  const count = info.entries.length;

  return (
    <div class="space-y-5">
      <ArchiveBar locale={locale} file={opened.file} info={info} maxEntries={ARCHIVE_LIMITS.maxEntries} onChange={reset} disabled={busy !== null} />

      {showPw && (
        <div class="space-y-2">
          {info.encrypted && <p class="alert-info">{F.encrypted}</p>}
          <PasswordField locale={locale} id="extract-pw" value={password} onInput={setPassword} inputRef={pwRef} />
        </div>
      )}

      {count > 0 && (
        <div class="space-y-3">
          <div class="flex flex-wrap gap-2">
            <button type="button" class="btn-primary" onClick={downloadZip} disabled={busy !== null}>
              <Icon name="download" />
              {selected.size ? fmt(L.downloadSelected, { count: selected.size }) : L.downloadAll}
            </button>
            {count > 1 && (
              <button
                type="button"
                class="btn-secondary"
                disabled={busy !== null}
                onClick={() => setSelected(selected.size ? new Set() : new Set(info.entries.map((e) => e.index)))}
              >
                {selected.size ? L.selectNone : L.selectAll}
              </button>
            )}
          </div>
          <div aria-live="polite">
            {busy && <ProgressBar value={progress} label={busy === 'zip' ? L.packing : L.extracting} />}
          </div>
          <ErrorMessage messages={error} />
        </div>
      )}

      {count > 0 && (
        <section class="card space-y-3 p-3 sm:p-4" aria-label={L.files}>
          <h2 class="font-semibold">{L.files}</h2>
          {count > 10 && (
            <div class="max-w-sm">
              <label class="label" for="extract-filter">
                {L.filter}
              </label>
              <input
                id="extract-filter"
                class="field"
                type="search"
                autoComplete="off"
                spellcheck={false}
                placeholder={L.filterPh}
                value={filter}
                onInput={(e) => setFilter(e.currentTarget.value)}
              />
            </div>
          )}
          {q ? (
            <div aria-live="polite" class="space-y-2">
              {matches.length === 0 && <p class="text-muted text-sm">{L.noMatch}</p>}
              {matches.length > MAX_MATCHES && (
                <p class="text-muted text-sm">{fmt(L.matchesCapped, { shown: MAX_MATCHES, count: matches.length })}</p>
              )}
              <ul class="space-y-0.5">{matches.slice(0, MAX_MATCHES).map((e) => fileRow(e, e.path))}</ul>
            </div>
          ) : (
            (tree.path === '' ? renderDir(tree, -1) : <ul class="space-y-0.5">{renderDir(tree, 0)}</ul>)
          )}
        </section>
      )}

      <p class="hint">{L.safety}</p>
      <p class="hint">{F.privacy}</p>
    </div>
  );
}
