/**
 * Tuỳ chọn công cụ được nhớ trong localStorage (chỉ tuỳ chọn, KHÔNG lưu nội dung người dùng).
 * Giá trị đã lưu chỉ được nhận nếu cùng kiểu với giá trị mặc định (và nằm trong danh sách cho phép, nếu có).
 */
import { useState } from 'preact/hooks';
import { readJson, writeJson } from '@/lib/storage';

type Allowed<T> = { [K in keyof T]?: readonly T[K][] };

export function loadPersisted<T extends object>(key: string, defaults: T, allowed: Allowed<T> = {}): T {
  const raw = readJson<unknown>(key, null);
  const out = { ...defaults };
  if (!raw || typeof raw !== 'object') return out;
  const src = raw as Record<string, unknown>;
  for (const k of Object.keys(defaults) as (keyof T)[]) {
    const v = src[k as string];
    const d = defaults[k];
    if (v === undefined || typeof v !== typeof d) continue;
    if (typeof d === 'number' && !Number.isFinite(v as number)) continue;
    if (Array.isArray(d) !== Array.isArray(v)) continue;
    const list = allowed[k];
    if (list && !list.includes(v as T[keyof T])) continue;
    out[k] = v as T[keyof T];
  }
  return out;
}

export function usePersisted<T extends object>(
  key: string,
  defaults: T,
  allowed: Allowed<T> = {},
): [T, <K extends keyof T>(k: K, v: T[K]) => void] {
  const [opts, setOpts] = useState<T>(() => loadPersisted(key, defaults, allowed));
  const set = <K extends keyof T>(k: K, v: T[K]) => {
    setOpts((prev) => {
      const next = { ...prev, [k]: v };
      writeJson(key, next);
      return next;
    });
  };
  return [opts, set];
}
