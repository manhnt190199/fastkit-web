/** Điều khiển dùng chung cho nhóm công cụ ảnh: nhóm nút chọn, thanh chất lượng, màu nền, hook tiện ích. */
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import type { Locale } from '@/tools/registry';
import { readJson, writeJson } from '@/lib/storage';
import { canEncode } from './decode';

let uid = 0;
/** ID ổn định cho label/aria (component chạy phía client, không SSR). */
export function useId(prefix = 'fk'): string {
  const [id] = useState(() => `${prefix}-${++uid}`);
  return id;
}

export interface SegOption<T extends string | number> {
  value: T;
  label: ComponentChildren;
  disabled?: boolean;
  title?: string;
}

/** Nhóm nút chọn một (class `seg`, nút con dùng aria-pressed). */
export function Seg<T extends string | number>(props: {
  label: string;
  value: T;
  options: SegOption<T>[];
  onChange: (v: T) => void;
  hint?: ComponentChildren;
  disabled?: boolean;
}) {
  const id = useId('seg');
  return (
    <div role="group" aria-labelledby={id}>
      <p id={id} class="label">
        {props.label}
      </p>
      <div class="seg">
        {props.options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={o.value === props.value}
            disabled={props.disabled || o.disabled}
            title={o.title}
            class="disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => props.onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
      {props.hint && <p class="hint mt-1">{props.hint}</p>}
    </div>
  );
}

const Q = {
  vi: { quality: 'Chất lượng', hint: 'Thấp hơn → file nhỏ hơn. 75–85% thường khó thấy khác biệt.' },
  en: { quality: 'Quality', hint: 'Lower means smaller files. 75–85% is usually hard to tell apart.' },
} as const;

/** Thanh trượt chất lượng 10–100%. */
export function QualityField(props: {
  locale: Locale;
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
  hint?: ComponentChildren;
}) {
  const id = useId('q');
  const pct = Math.round(props.value * 100);
  return (
    <div>
      <label for={id} class="label flex justify-between">
        <span>{Q[props.locale].quality}</span>
        <span class="text-primary tabular-nums">{pct}%</span>
      </label>
      <input
        id={id}
        type="range"
        min={10}
        max={100}
        step={5}
        value={pct}
        disabled={props.disabled}
        aria-valuetext={`${pct}%`}
        class="accent-primary h-11 w-full cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
        onInput={(e) => props.onChange(Number(e.currentTarget.value) / 100)}
      />
      <p class="hint">{props.hint ?? Q[props.locale].hint}</p>
    </div>
  );
}

/** Ô chọn màu (nền khi xuất JPG từ ảnh trong suốt). */
export function ColorField(props: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
}) {
  const id = useId('c');
  return (
    <div>
      <label for={id} class="label">
        {props.label}
      </label>
      <div class="flex items-center gap-3">
        <input
          id={id}
          type="color"
          value={props.value}
          class="border-field h-11 w-16 cursor-pointer rounded-lg border bg-transparent p-1"
          onInput={(e) => props.onChange(e.currentTarget.value)}
        />
        <span class="text-muted font-mono text-sm">{props.value}</span>
      </div>
      {props.hint && <p class="hint mt-1">{props.hint}</p>}
    </div>
  );
}

/** Trình duyệt có xuất được WebP không (null = đang kiểm tra). */
export function useWebpSupport(): boolean | null {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    canEncode('image/webp').then((v) => alive && setOk(v));
    return () => {
      alive = false;
    };
  }, []);
  return ok;
}

/** Tuỳ chọn được nhớ trong localStorage (chỉ tuỳ chọn giao diện, không phải nội dung người dùng). */
export function useStoredOptions<T>(
  key: string,
  sanitize: (v: unknown) => T,
): [T, (patch: Partial<T>) => void] {
  const [opts, setOpts] = useState<T>(() => sanitize(readJson<unknown>(key, null)));
  const update = (patch: Partial<T>) =>
    setOpts((prev) => {
      const next = { ...prev, ...patch };
      writeJson(key, next);
      return next;
    });
  return [opts, update];
}
