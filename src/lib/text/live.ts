/**
 * Hook "kết quả trực tiếp": tính lại khi gõ (debounce), nhưng với văn bản lớn
 * (> LIVE_LIMIT ký tự) thì chuyển sang chế độ bấm nút "Xử lý" để không làm khựng trang.
 */
import { useEffect, useRef, useState } from 'preact/hooks';

export const LIVE_LIMIT = 200_000;

export interface LiveResult<T> {
  value: T | undefined;
  error: unknown;
  /** true: văn bản lớn, cần bấm nút để xử lý. */
  manual: boolean;
  /** true: đầu vào đã đổi nhưng kết quả chưa cập nhật (chế độ thủ công). */
  stale: boolean;
  run: () => void;
}

export function useLive<T>(compute: () => T, deps: unknown[], size: number): LiveResult<T> {
  const fn = useRef(compute);
  fn.current = compute;
  const [state, setState] = useState<{ value: T | undefined; error: unknown; stale: boolean }>({
    value: undefined,
    error: null,
    stale: false,
  });
  const manual = size > LIVE_LIMIT;

  const run = () => {
    try {
      setState({ value: fn.current(), error: null, stale: false });
    } catch (e) {
      setState({ value: undefined, error: e, stale: false });
    }
  };

  useEffect(() => {
    if (manual) {
      setState((s) => (s.stale ? s : { ...s, stale: true }));
      return;
    }
    // Văn bản nhỏ: tính ngay; vừa: chờ 150 ms sau lần gõ cuối.
    const id = setTimeout(run, size > 20_000 ? 150 : 0);
    return () => clearTimeout(id);
  }, [...deps, manual]);

  return { ...state, manual, run };
}
