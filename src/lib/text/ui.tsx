/**
 * Thành phần giao diện dùng chung cho nhóm công cụ văn bản / lập trình:
 * ô nhập văn bản (mở file .txt, xoá), ô kết quả chỉ đọc (sao chép, tải về), thanh "Xử lý" cho văn bản lớn.
 * Mọi văn bản người dùng chỉ được đặt vào `value` của textarea hoặc text node → không bao giờ thành HTML.
 */
import { useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { Locale } from '@/tools/registry';
import { LIMITS } from '@/config/limits';
import { t, fmt } from '@/i18n';
import { formatBytes, formatNumber } from '@/lib/format';
import { downloadText } from '@/lib/download';
import { CopyButton } from '@/ui/CopyButton';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { MAX_TEXT_FILE_BYTES, readTextFile, type ReadTextError } from './file';
import { textStrings } from './strings';

interface TextInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  locale: Locale;
  placeholder?: string;
  rows?: number;
  /** Cho phép mở file .txt (mặc định có). */
  allowFile?: boolean;
  /** Thêm nút/tuỳ chọn ở thanh trên cùng. */
  toolbar?: ComponentChildren;
  maxChars?: number;
  class?: string;
  spellcheck?: boolean;
  /** Thuộc tính accept của hộp chọn file (mặc định .txt). */
  accept?: string;
  /** Nhãn nút mở file (mặc định "Mở file .txt"). */
  fileLabel?: string;
}

export function TextInput(props: TextInputProps) {
  const { id, label, value, onChange, locale, rows = 10, allowFile = true } = props;
  const maxChars = props.maxChars ?? LIMITS.maxTextChars;
  const ui = t(locale).ui;
  const S = textStrings(locale);
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      onChange(await readTextFile(file, maxChars));
    } catch (e) {
      const err = e as ReadTextError;
      const name = file.name || 'file';
      const msg =
        err.code === 'empty'
          ? S.fileEmpty
          : err.code === 'tooLarge'
            ? fmt(S.fileTooLarge, {
                size: formatBytes(file.size, locale),
                max: formatBytes(MAX_TEXT_FILE_BYTES, locale),
              })
            : err.code === 'binary'
              ? fmt(S.fileBinary, { name })
              : err.code === 'tooLong'
                ? fmt(S.fileTooLong, { max: formatNumber(maxChars, locale) })
                : S.fileRead;
      setError(msg);
    }
  };

  return (
    <div class={props.class}>
      <div class="mb-1 flex flex-wrap items-end justify-between gap-2">
        <label for={id} class="label mb-0">
          {label}
        </label>
        <div class="flex flex-wrap items-center gap-1">
          {props.toolbar}
          {allowFile && (
            <>
              <button type="button" class="btn-ghost btn-sm" onClick={() => fileRef.current?.click()}>
                <Icon name="upload" size={16} />
                {props.fileLabel ?? S.openFile}
              </button>
              <input
                ref={fileRef}
                type="file"
                class="sr-only"
                tabIndex={-1}
                aria-hidden="true"
                accept={props.accept ?? '.txt,text/plain'}
                onChange={(e) => {
                  const el = e.currentTarget;
                  const f = el.files?.[0];
                  el.value = '';
                  void onFile(f);
                }}
              />
            </>
          )}
          <button
            type="button"
            class="btn-ghost btn-sm"
            disabled={!value}
            onClick={() => {
              onChange('');
              setError(null);
            }}
          >
            <Icon name="trash" size={16} />
            {ui.clear}
          </button>
        </div>
      </div>
      <textarea
        id={id}
        class="field"
        rows={rows}
        value={value}
        maxLength={maxChars}
        placeholder={props.placeholder ?? S.placeholder}
        spellcheck={props.spellcheck ?? false}
        autoComplete="off"
        onInput={(e) => onChange(e.currentTarget.value)}
      />
      <p class="hint mt-1">{fmt(S.chars, { n: formatNumber(value.length, locale) })}</p>
      {value.length >= maxChars && (
        <p class="alert-warning mt-2">{fmt(S.tooLong, { max: formatNumber(maxChars, locale) })}</p>
      )}
      <ErrorMessage messages={error} />
    </div>
  );
}

interface OutputBoxProps {
  id: string;
  label: string;
  value: string;
  locale: Locale;
  filename: string;
  mime?: string;
  rows?: number;
  /** Giới hạn số ký tự hiển thị trong ô (sao chép/tải về vẫn đầy đủ). */
  displayLimit?: number;
  extra?: ComponentChildren;
}

/** Ô kết quả chỉ đọc + nút Sao chép, Tải về. */
export function OutputBox(props: OutputBoxProps) {
  const { id, label, value, locale, filename, rows = 10 } = props;
  const S = textStrings(locale);
  const shown =
    props.displayLimit && value.length > props.displayLimit
      ? value.slice(0, props.displayLimit) + '…'
      : value;
  return (
    <div>
      <label for={id} class="label">
        {label}
      </label>
      <textarea id={id} class="field" rows={rows} value={shown} readOnly spellcheck={false} />
      <div class="mt-2 flex flex-wrap gap-2">
        <CopyButton text={value} locale={locale} />
        <button
          type="button"
          class="btn-secondary"
          disabled={!value}
          onClick={() => downloadText(value, filename, props.mime)}
        >
          <Icon name="download" />
          {fmt(S.downloadAs, { ext: filename.slice(filename.lastIndexOf('.')) })}
        </button>
        {props.extra}
      </div>
    </div>
  );
}

/** Thông báo + nút "Xử lý" khi văn bản lớn (chế độ thủ công). */
export function ManualBar({ locale, stale, onRun }: { locale: Locale; stale: boolean; onRun: () => void }) {
  const S = textStrings(locale);
  return (
    <div class="alert-info flex-wrap items-center justify-between">
      <p>{S.manual}</p>
      <button type="button" class="btn-primary" onClick={onRun} disabled={!stale}>
        {S.process}
      </button>
    </div>
  );
}
