/** Thành phần giao diện + hook dùng chung cho bộ công cụ PDF mở rộng. */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Locale } from '@/tools/registry';
import type { CheckedFile } from '@/lib/security/validate-files';
import { Dropzone } from '@/ui/Dropzone';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { ProgressBar } from '@/ui/ProgressBar';
import { PDF_T } from '@/lib/pdf/strings';
import { describeKitError } from './strings';

/** Màn hình chọn file PDF ban đầu. */
export function PdfDrop(props: {
  locale: Locale;
  toolId: string;
  title: string;
  loading: boolean;
  error: string | null;
  onFiles: (files: CheckedFile[]) => void;
  multiple?: boolean;
}) {
  return (
    <div class="space-y-4">
      <Dropzone
        locale={props.locale}
        accept={['pdf']}
        toolId={props.toolId}
        onFiles={props.onFiles}
        title={props.title}
        multiple={props.multiple}
        disabled={props.loading}
      />
      {props.loading && <ProgressBar label={PDF_T[props.locale].reading} />}
      <ErrorMessage messages={props.error} />
    </div>
  );
}

/**
 * Chạy một tác vụ nặng: quản lý trạng thái bận, tiến độ, lỗi (câu dễ hiểu), bỏ qua kết quả nếu đã unmount.
 */
export function useJob(locale: Locale) {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | undefined>(0);
  const [error, setError] = useState<string | null>(null);
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );
  const run = async <R,>(fn: (onProgress: (v: number) => void) => Promise<R>, name = ''): Promise<R | null> => {
    setBusy(true);
    setError(null);
    setProgress(0);
    try {
      const r = await fn((v) => alive.current && setProgress(v));
      return alive.current ? r : null;
    } catch (e) {
      if (alive.current) setError(describeKitError(e, locale, name));
      return null;
    } finally {
      if (alive.current) setBusy(false);
    }
  };
  return { busy, progress, error, setError, setProgress, run, alive };
}

/** Ô chọn màu + mã màu. */
export function ColorField({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label class="label" for={id}>
        {label}
      </label>
      <div class="flex items-center gap-2">
        <input
          id={id}
          type="color"
          class="border-field h-11 w-14 cursor-pointer rounded-lg border bg-transparent p-1"
          value={value}
          onInput={(e) => onChange(e.currentTarget.value)}
        />
        <span class="text-muted font-mono text-sm">{value.toUpperCase()}</span>
      </div>
    </div>
  );
}

/** Ô số có nhãn (giá trị được kẹp khi rời ô). */
export function NumberField(props: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  hint?: string;
}) {
  const [text, setText] = useState(String(props.value));
  useEffect(() => setText(String(props.value)), [props.value]);
  const commit = (s: string) => {
    const n = Number(s.replace(',', '.'));
    if (Number.isFinite(n)) props.onChange(Math.min(props.max, Math.max(props.min, n)));
    else setText(String(props.value));
  };
  return (
    <div>
      <label class="label" for={props.id}>
        {props.label}
      </label>
      <input
        id={props.id}
        class="field"
        type="number"
        inputMode="decimal"
        min={props.min}
        max={props.max}
        step={props.step ?? 1}
        value={text}
        onInput={(e) => {
          const s = e.currentTarget.value;
          setText(s);
          const n = Number(s);
          if (s !== '' && Number.isFinite(n) && n >= props.min && n <= props.max) props.onChange(n);
        }}
        onBlur={(e) => commit(e.currentTarget.value)}
        aria-describedby={props.hint ? `${props.id}-hint` : undefined}
      />
      {props.hint && (
        <p id={`${props.id}-hint`} class="hint mt-1">
          {props.hint}
        </p>
      )}
    </div>
  );
}

/** Thanh trượt có hiển thị giá trị. */
export function RangeField(props: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  display: string;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <label class="label flex justify-between" for={props.id}>
        <span>{props.label}</span>
        <span class="text-muted font-normal">{props.display}</span>
      </label>
      <input
        id={props.id}
        type="range"
        class="accent-primary h-11 w-full cursor-pointer"
        min={props.min}
        max={props.max}
        step={props.step ?? 1}
        value={props.value}
        onInput={(e) => props.onChange(Number(e.currentTarget.value))}
      />
    </div>
  );
}

/** Nhóm nút chọn một (segmented). */
export function Seg<V extends string | number>(props: {
  label: string;
  value: V;
  options: readonly { value: V; label: string }[];
  onChange: (v: V) => void;
  disabled?: boolean;
}) {
  return (
    <div>
      <p class="label">{props.label}</p>
      <div class="seg" role="group" aria-label={props.label}>
        {props.options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={props.value === o.value}
            onClick={() => props.onChange(o.value)}
            disabled={props.disabled}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
