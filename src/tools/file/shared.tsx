/** Thành phần giao diện dùng chung cho nhóm công cụ file nén. */
import type { Locale } from '@/tools/registry';
import { formatBytes } from '@/lib/format';
import { fmt } from '@/i18n';
import { Icon } from '@/ui/Icon';
import type { OpenResult } from '@/lib/archive/protocol';

export const FILE_T = {
  vi: {
    privacy: 'File được xử lý ngay trong trình duyệt của bạn, không tải lên máy chủ.',
    changeFile: 'Chọn file khác',
    reading: 'Đang đọc file nén…',
    summary: '{count} file · {size} sau khi giải nén',
    summaryUnknown: '{count} file',
    truncated: 'File nén có hơn {max} mục; công cụ chỉ đọc {max} mục đầu tiên.',
    partial: 'File nén có vẻ bị hỏng ở phần sau: chỉ đọc được các file liệt kê dưới đây.',
    skipped: 'Đã bỏ qua {count} liên kết (symlink) / mục đặc biệt vì lý do an toàn.',
    encrypted: 'Một số file được đặt mật khẩu (có biểu tượng ổ khoá). Nhập mật khẩu trước khi giải nén.',
    gzipSingle: 'File .gz này chứa một file đơn (không phải thư mục nén TAR).',
    password: 'Mật khẩu file nén',
    passwordHint: 'Mật khẩu chỉ dùng trên máy bạn để giải mã, không gửi đi đâu.',
    empty: 'Không tìm thấy file nào trong file nén này.',
  },
  en: {
    privacy: 'Files are processed in your browser and never uploaded.',
    changeFile: 'Choose another file',
    reading: 'Reading archive…',
    summary: '{count} files · {size} when extracted',
    summaryUnknown: '{count} files',
    truncated: 'The archive has more than {max} entries; only the first {max} are read.',
    partial: 'The archive seems damaged near the end: only the files listed below could be read.',
    skipped: 'Skipped {count} symbolic links / special entries for safety.',
    encrypted: 'Some files are password-protected (marked with a lock). Enter the password before extracting.',
    gzipSingle: 'This .gz file contains a single file (not a TAR folder archive).',
    password: 'Archive password',
    passwordHint: 'The password is only used on your device to decrypt; it is never sent anywhere.',
    empty: 'No files were found in this archive.',
  },
} as const;

export function totalSize(info: OpenResult): { size: number; known: boolean } {
  let size = 0;
  let known = true;
  for (const e of info.entries) {
    if (e.size < 0) known = false;
    else size += e.size;
  }
  return { size, known };
}

/** Thanh thông tin file nén đang mở + cảnh báo khi đọc. */
export function ArchiveBar({
  locale,
  file,
  info,
  maxEntries,
  onChange,
  disabled,
}: {
  locale: Locale;
  file: File;
  info: OpenResult;
  maxEntries: number;
  onChange: () => void;
  disabled?: boolean;
}) {
  const L = FILE_T[locale];
  const { size, known } = totalSize(info);
  const count = info.entries.length;
  return (
    <div class="space-y-3">
      <div class="card flex items-center gap-3 p-3">
        <span class="tone-file flex h-11 w-11 shrink-0 items-center justify-center rounded-lg">
          <Icon name="fl-zip" />
        </span>
        <div class="min-w-0 flex-1">
          <p class="truncate font-semibold" title={file.name}>
            {file.name}
          </p>
          <p class="text-muted text-sm">
            {formatBytes(file.size, locale)} ·{' '}
            {known ? fmt(L.summary, { count, size: formatBytes(size, locale) }) : fmt(L.summaryUnknown, { count })}
          </p>
        </div>
        <button type="button" class="btn-ghost btn-sm shrink-0" onClick={onChange} disabled={disabled}>
          {L.changeFile}
        </button>
      </div>
      {info.mode === 'gzip' && <p class="alert-info">{L.gzipSingle}</p>}
      {info.truncated && <p class="alert-warning">{fmt(L.truncated, { max: maxEntries })}</p>}
      {info.partialError && <p class="alert-warning">{L.partial}</p>}
      {info.skipped > 0 && <p class="alert-info">{fmt(L.skipped, { count: info.skipped })}</p>}
      {count === 0 && <p class="alert-warning">{L.empty}</p>}
    </div>
  );
}

/** Ô nhập mật khẩu file nén. */
export function PasswordField({
  locale,
  id,
  value,
  onInput,
  inputRef,
}: {
  locale: Locale;
  id: string;
  value: string;
  onInput: (v: string) => void;
  inputRef?: { current: HTMLInputElement | null };
}) {
  const L = FILE_T[locale];
  return (
    <div class="max-w-sm space-y-1.5">
      <label class="label" for={id}>
        {L.password}
      </label>
      <input
        id={id}
        ref={inputRef}
        class="field"
        type="password"
        autoComplete="off"
        spellcheck={false}
        value={value}
        onInput={(e) => onInput(e.currentTarget.value)}
        aria-describedby={`${id}-hint`}
      />
      <p id={`${id}-hint`} class="hint">
        {L.passwordHint}
      </p>
    </div>
  );
}
