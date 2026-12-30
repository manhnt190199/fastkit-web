/**
 * Chọn phạm vi trang: "Tất cả trang" hoặc nhập khoảng trang (1-3, 5, 8-). Trả kết quả qua `usePageRange`.
 */
import { useMemo, useState } from 'preact/hooks';
import type { Locale } from '@/tools/registry';
import { fmt } from '@/i18n';
import { parsePageRanges, rangesToIndices } from '@/lib/pdf/ranges';
import { describeRangeError, PDF_T } from '@/lib/pdf/strings';
import { KIT_T } from './strings';

export interface PageRangeState {
  all: boolean;
  text: string;
  setAll: (v: boolean) => void;
  setText: (v: string) => void;
  /** Chỉ số trang (0..n-1, tăng dần, không trùng) hoặc null nếu khoảng nhập chưa hợp lệ. */
  indices: number[] | null;
  error: string | null;
}

export function usePageRange(pageCount: number, locale: Locale, initialAll = true): PageRangeState {
  const [all, setAll] = useState(initialAll);
  const [text, setText] = useState('');
  const parsed = useMemo(() => {
    if (all || !pageCount) return { indices: Array.from({ length: pageCount }, (_, i) => i), error: null };
    const r = parsePageRanges(text, pageCount);
    if (!r.ok) return { indices: null, error: r.error.kind === 'empty' ? null : describeRangeError(r.error, locale) };
    return { indices: [...new Set(rangesToIndices(r.ranges, true))].sort((a, b) => a - b), error: null };
  }, [all, text, pageCount, locale]);
  return { all, text, setAll, setText, ...parsed };
}

interface Props {
  id: string;
  locale: Locale;
  state: PageRangeState;
  total: number;
  label?: string;
  disabled?: boolean;
}

export function PageRangeField({ id, locale, state, total, label, disabled }: Props) {
  const K = KIT_T[locale];
  return (
    <fieldset class="space-y-2" disabled={disabled}>
      <legend class="label">{label ?? K.applyTo}</legend>
      <div class="seg" role="group" aria-label={label ?? K.applyTo}>
        <button type="button" aria-pressed={state.all} onClick={() => state.setAll(true)}>
          {K.allPages}
        </button>
        <button type="button" aria-pressed={!state.all} onClick={() => state.setAll(false)}>
          {K.somePages}
        </button>
      </div>
      {!state.all && (
        <div class="space-y-1">
          <label class="sr-only" for={id}>
            {K.rangeLabel}
          </label>
          <input
            id={id}
            class="field max-w-sm"
            type="text"
            autoComplete="off"
            spellcheck={false}
            placeholder={K.rangePh}
            value={state.text}
            onInput={(e) => state.setText(e.currentTarget.value)}
            aria-invalid={!!state.error}
            aria-describedby={`${id}-hint`}
          />
          <p id={`${id}-hint`} class="hint">
            {PDF_T[locale].rangeHint}
          </p>
          {state.error && <p class="alert-warning">{state.error}</p>}
          {state.indices && <p class="text-sm">{fmt(K.selectedCount, { count: state.indices.length, total })}</p>}
        </div>
      )}
    </fieldset>
  );
}
