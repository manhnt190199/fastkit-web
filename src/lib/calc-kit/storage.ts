/** Ghi nhớ tuỳ chọn/ô nhập của công cụ tính toán vào localStorage (qua lib/storage, có try/catch). */
import { useState } from 'preact/hooks';
import { readJson, writeJson } from '@/lib/storage';

/**
 * useState có lưu: đọc `key` lúc khởi tạo, chạy `sanitize` để bỏ dữ liệu hỏng/cũ, ghi lại mỗi lần đổi.
 * CHỈ dùng cho số liệu người dùng tự nhập/tuỳ chọn — không lưu nội dung file.
 */
export function useStored<T>(key: string, initial: T, sanitize?: (raw: unknown, initial: T) => T) {
  const [value, setValue] = useState<T>(() => {
    const raw = readJson<unknown>(key, undefined);
    if (raw === undefined) return initial;
    try {
      return sanitize ? sanitize(raw, initial) : mergeShallow(raw, initial);
    } catch {
      return initial;
    }
  });
  const set = (next: T | ((prev: T) => T)) => {
    setValue((prev) => {
      const v = typeof next === 'function' ? (next as (p: T) => T)(prev) : next;
      writeJson(key, v);
      return v;
    });
  };
  return [value, set] as const;
}

/** Gộp nông: chỉ nhận khoá có trong `initial` và cùng kiểu dữ liệu (string/number/boolean). */
export function mergeShallow<T>(raw: unknown, initial: T): T {
  if (typeof initial !== 'object' || initial === null || Array.isArray(initial)) {
    return typeof raw === typeof initial ? (raw as T) : initial;
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return initial;
  const out = { ...initial } as Record<string, unknown>;
  for (const [k, v] of Object.entries(initial as Record<string, unknown>)) {
    const r = (raw as Record<string, unknown>)[k];
    if (r !== undefined && typeof r === typeof v && (v === null || typeof v !== 'object')) out[k] = r;
  }
  return out as T;
}
