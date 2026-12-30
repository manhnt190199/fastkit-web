/**
 * Chạy tác vụ regex trong Web Worker có thời hạn. Mỗi lần chạy một worker mới và luôn terminate
 * → regex "treo" (VD (a+)+$) bị huỷ sau REGEX_TIMEOUT_MS thay vì khoá trang.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { runWorker } from '@/lib/worker-client';
import type { RegexTask, RegexTaskResult } from './regex';

export const REGEX_TIMEOUT_MS = 3000;

export function runRegexInWorker(task: RegexTask, signal?: AbortSignal): Promise<RegexTaskResult> {
  return runWorker<RegexTaskResult>(
    () => new Worker(new URL('./regex.worker.ts', import.meta.url), { type: 'module' }),
    task,
    [],
    { timeoutMs: REGEX_TIMEOUT_MS, signal },
  );
}

export interface RegexRunState {
  result: RegexTaskResult | null;
  /** 'syntax' (kèm message), 'timeout' hoặc lỗi khác. */
  error: { code: string; message: string } | null;
  busy: boolean;
}

/**
 * Chạy `task` trong worker mỗi khi `key` đổi (chờ `delay` ms sau lần gõ cuối, huỷ lần chạy cũ).
 * `task` = null → xoá kết quả.
 */
export function useRegexWorker(task: RegexTask | null, key: string, delay = 250): RegexRunState {
  const [state, setState] = useState<RegexRunState>({ result: null, error: null, busy: false });
  const ctl = useRef<AbortController | null>(null);
  useEffect(() => {
    ctl.current?.abort();
    if (!task) {
      setState({ result: null, error: null, busy: false });
      return;
    }
    const c = new AbortController();
    ctl.current = c;
    setState((s) => ({ ...s, busy: true }));
    const id = setTimeout(() => {
      runRegexInWorker(task, c.signal).then(
        (result) => {
          if (!c.signal.aborted) setState({ result, error: null, busy: false });
        },
        (e: { code?: string; message?: string }) => {
          if (c.signal.aborted || e.code === 'aborted') return;
          setState({ result: null, error: { code: e.code ?? 'generic', message: e.message ?? '' }, busy: false });
        },
      );
    }, delay);
    return () => {
      clearTimeout(id);
      c.abort();
    };
  }, [key]);
  return state;
}
