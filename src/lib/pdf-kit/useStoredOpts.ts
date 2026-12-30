/**
 * Tuỳ chọn công cụ nhớ trong localStorage (CHỈ tuỳ chọn giao diện, không bao giờ lưu nội dung file hay mật khẩu).
 * `sanitize` nhận dữ liệu đã lưu (có thể cũ/hỏng) và trả về tuỳ chọn hợp lệ.
 */
import { useState } from 'preact/hooks';
import { readJson, writeJson } from '@/lib/storage';

export function useStoredOpts<T extends object>(key: string, sanitize: (raw: Partial<T>) => T) {
  const [opts, setOpts] = useState<T>(() => sanitize(readJson<Partial<T>>(key, {}) ?? {}));
  const update = (patch: Partial<T>) =>
    setOpts((prev) => {
      const next = { ...prev, ...patch };
      writeJson(key, next);
      return next;
    });
  return [opts, update] as const;
}

/** Helpers kiểm tra giá trị đọc từ localStorage. */
export const pick = <V extends string>(v: unknown, allowed: readonly V[], fallback: V): V =>
  allowed.includes(v as V) ? (v as V) : fallback;

export const num = (v: unknown, min: number, max: number, fallback: number): number => {
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? n : fallback;
};

export const bool = (v: unknown, fallback: boolean): boolean => (typeof v === 'boolean' ? v : fallback);

export const hex = (v: unknown, fallback: string): string =>
  typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : fallback;
