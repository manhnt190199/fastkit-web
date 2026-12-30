/** Thành phần giao diện dùng chung cho nhóm công cụ tính toán. */
import type { ComponentChildren } from 'preact';
import { Icon } from '@/ui/Icon';
import { formatInput, parseNum, type Loc } from './number';

const INVALID: Record<Loc, string> = {
  vi: 'Số không hợp lệ. Ví dụ: 1.000.000 hoặc 1,5',
  en: 'Not a valid number. Example: 1,000,000 or 1.5',
};

interface NumberFieldProps {
  id: string;
  label: ComponentChildren;
  value: string;
  onValue: (text: string) => void;
  locale: Loc;
  /** Đơn vị hiển thị trong ô (đ, %, kWh…). */
  suffix?: string;
  hint?: ComponentChildren;
  /** Lỗi do công cụ kiểm tra (ngoài lỗi "không phải số" có sẵn). */
  error?: string | null;
  placeholder?: string;
  /** Định dạng lại khi rời ô (mặc định có). */
  formatOnBlur?: boolean;
  /** Số chữ số thập phân giữ lại khi định dạng lại. */
  maxFrac?: number;
  integer?: boolean;
  class?: string;
  inputClass?: string;
  disabled?: boolean;
}

/**
 * Ô nhập số chấp nhận "1.000.000", "1,5", "1 000 000"… Giá trị là chuỗi người dùng gõ; công cụ tự gọi
 * parseNum(value, locale). Tự báo lỗi khi không đọc được số.
 */
export function NumberField(p: NumberFieldProps) {
  const parsed = parseNum(p.value, p.locale);
  const invalid = p.value.trim() !== '' && parsed == null;
  const err = invalid ? INVALID[p.locale] : (p.error ?? null);
  const hintId = `${p.id}-hint`;
  const errId = `${p.id}-err`;
  const described = [p.hint ? hintId : '', err ? errId : ''].filter(Boolean).join(' ') || undefined;
  return (
    <div class={p.class}>
      <label class="label" for={p.id}>
        {p.label}
      </label>
      <div class="relative">
        <input
          id={p.id}
          class={`field font-mono ${p.suffix ? 'pr-14' : ''} ${p.inputClass ?? ''}`}
          type="text"
          inputMode={p.integer ? 'numeric' : 'decimal'}
          autoComplete="off"
          spellcheck={false}
          maxLength={32}
          placeholder={p.placeholder}
          value={p.value}
          disabled={p.disabled}
          aria-invalid={err ? 'true' : undefined}
          aria-describedby={described}
          onInput={(e) => p.onValue(e.currentTarget.value)}
          onBlur={() => {
            if (p.formatOnBlur === false || parsed == null) return;
            const v = formatInput(parsed, p.locale, p.integer ? 0 : (p.maxFrac ?? 6));
            if (v !== p.value) p.onValue(v);
          }}
        />
        {p.suffix && (
          <span class="text-muted pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm" aria-hidden="true">
            {p.suffix}
          </span>
        )}
      </div>
      {p.hint && (
        <p id={hintId} class="hint mt-1">
          {p.hint}
        </p>
      )}
      {err && (
        <p id={errId} class="text-error mt-1 text-sm" role="alert">
          {err}
        </p>
      )}
    </div>
  );
}

export interface SegOption<T extends string> {
  value: T;
  label: ComponentChildren;
}

/** Nhóm nút chọn một (segmented control) với aria-pressed. */
export function Seg<T extends string>({
  label,
  value,
  options,
  onChange,
  class: cls = '',
}: {
  label: string;
  value: T;
  options: readonly SegOption<T>[];
  onChange: (v: T) => void;
  class?: string;
}) {
  return (
    <div role="group" aria-label={label} class={`seg ${cls}`}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Một dòng kết quả "nhãn — giá trị" trong bảng. */
export function ResultRow({
  label,
  value,
  strong,
  muted,
  highlight,
}: {
  label: ComponentChildren;
  value: ComponentChildren;
  strong?: boolean;
  muted?: boolean;
  highlight?: boolean;
}) {
  if (highlight)
    return (
      <tr class="bg-primary-soft">
        <th scope="row" class="px-2 py-3 text-left text-base font-semibold">
          {label}
        </th>
        <td class="text-primary px-2 py-3 text-right font-mono text-lg font-semibold whitespace-nowrap">{value}</td>
      </tr>
    );
  return (
    <tr class={muted ? 'text-muted' : ''}>
      <th scope="row" class={`px-2 py-2 text-left ${strong ? 'font-semibold' : 'font-normal'}`}>
        {label}
      </th>
      <td class={`px-2 py-2 text-right font-mono whitespace-nowrap ${strong ? 'font-semibold' : ''}`}>{value}</td>
    </tr>
  );
}

/** Thẻ kết quả gồm tiêu đề + bảng 2 cột (dùng với ResultRow). */
export function ResultTable({
  title,
  children,
  colLabels = ['', ''],
  actions,
}: {
  title?: ComponentChildren;
  children: ComponentChildren;
  colLabels?: [string, string];
  actions?: ComponentChildren;
}) {
  return (
    <section class="card overflow-x-auto p-4" aria-live="polite">
      {(title || actions) && (
        <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 class="text-lg font-semibold">{title}</h2>}
          {actions}
        </div>
      )}
      <table class="w-full text-sm">
        <thead class="sr-only">
          <tr>
            <th scope="col">{colLabels[0]}</th>
            <th scope="col">{colLabels[1]}</th>
          </tr>
        </thead>
        <tbody class="divide-line divide-y">{children}</tbody>
      </table>
    </section>
  );
}

/** Ghi chú/khuyến cáo (info | warning). */
export function Note({ kind = 'info', children }: { kind?: 'info' | 'warning'; children: ComponentChildren }) {
  return (
    <div class={kind === 'warning' ? 'alert-warning' : 'alert-info'} role="note">
      <Icon name={kind === 'warning' ? 'alert' : 'info'} class="mt-0.5 shrink-0" />
      <div class="min-w-0">{children}</div>
    </div>
  );
}

/** Ô kết quả lớn (thẻ số nổi bật). */
export function BigStat({ label, value, sub }: { label: ComponentChildren; value: ComponentChildren; sub?: ComponentChildren }) {
  return (
    <div class="card p-4">
      <p class="hint">{label}</p>
      <p class="text-primary mt-1 font-mono text-2xl font-bold break-all">{value}</p>
      {sub && <p class="hint mt-1">{sub}</p>}
    </div>
  );
}
