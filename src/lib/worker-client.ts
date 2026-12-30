/**
 * Chạy một tác vụ trong Web Worker với: timeout, báo tiến độ, huỷ, và LUÔN terminate worker
 * khi xong (giải phóng bộ nhớ đã dùng cho file).
 *
 * Giao thức tin nhắn worker → main:
 *   { type: 'progress', value: 0..1 }
 *   { type: 'done', result: any }
 *   { type: 'error', code?: string, message: string }
 *
 * Cách dùng (Vite tự bundle worker thành file riêng, CSP worker-src 'self'):
 *   const r = await runWorker(
 *     () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
 *     { ...payload }, [arrayBuffer], { onProgress: setProgress, signal },
 *   );
 */
import { LIMITS } from '@/config/limits';

export class WorkerTaskError extends Error {
  constructor(
    message: string,
    public code: string = 'generic',
  ) {
    super(message);
  }
}

export interface RunOptions {
  timeoutMs?: number;
  onProgress?: (value: number) => void;
  signal?: AbortSignal;
}

type Msg =
  | { type: 'progress'; value: number }
  | { type: 'done'; result: unknown }
  | { type: 'error'; code?: string; message: string };

export function runWorker<T>(
  create: () => Worker,
  payload: unknown,
  transfer: Transferable[] = [],
  opts: RunOptions = {},
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    // Đã huỷ từ trước (sự kiện 'abort' sẽ không bắn lại): dừng ngay, không tạo worker.
    if (opts.signal?.aborted) {
      reject(new WorkerTaskError('aborted', 'aborted'));
      return;
    }
    let worker: Worker;
    try {
      worker = create();
    } catch (e) {
      reject(new WorkerTaskError(String(e), 'unsupported'));
      return;
    }
    let settled = false;
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      opts.signal?.removeEventListener('abort', onAbort);
      worker.terminate();
      fn();
    };
    const onAbort = () => finish(() => reject(new WorkerTaskError('aborted', 'aborted')));
    const timer = setTimeout(
      () => finish(() => reject(new WorkerTaskError('timeout', 'timeout'))),
      opts.timeoutMs ?? LIMITS.workerTimeoutMs,
    );
    opts.signal?.addEventListener('abort', onAbort);
    worker.onmessage = (ev: MessageEvent<Msg>) => {
      const m = ev.data;
      if (m.type === 'progress') opts.onProgress?.(m.value);
      else if (m.type === 'done') finish(() => resolve(m.result as T));
      else if (m.type === 'error') finish(() => reject(new WorkerTaskError(m.message, m.code ?? 'generic')));
    };
    worker.onerror = (ev) => {
      ev.preventDefault();
      finish(() => reject(new WorkerTaskError(ev.message || 'worker error', 'generic')));
    };
    worker.onmessageerror = () => finish(() => reject(new WorkerTaskError('message error', 'generic')));
    try {
      worker.postMessage(payload, transfer);
    } catch (e) {
      // VD DataCloneError (dữ liệu không sao chép được, buffer đã bị chuyển đi) hoặc thiếu bộ nhớ khi sao chép:
      // báo lỗi ngay và giải phóng worker thay vì treo tới hết thời gian chờ.
      const isMem = e instanceof RangeError || /memory|allocation/i.test(String((e as Error)?.message ?? e));
      finish(() => reject(new WorkerTaskError(String((e as Error)?.message ?? e), isMem ? 'memory' : 'generic')));
    }
  });
}

/**
 * Tiện ích phía worker: bọc hàm xử lý, tự gửi progress/done/error.
 *   // worker.ts
 *   import { exposeTask } from '@/lib/worker-client';
 *   exposeTask(async (input, progress) => { ...; progress(0.5); return { result, transfer: [buf] }; });
 */
export function exposeTask<I, O>(
  fn: (input: I, progress: (v: number) => void) => Promise<{ result: O; transfer?: Transferable[] }>,
): void {
  const scope = self as unknown as DedicatedWorkerGlobalScope;
  scope.onmessage = async (ev: MessageEvent<I>) => {
    try {
      const { result, transfer } = await fn(ev.data, (value) => scope.postMessage({ type: 'progress', value }));
      scope.postMessage({ type: 'done', result }, transfer ?? []);
    } catch (e) {
      const err = e as { code?: string; message?: string };
      const isMem = e instanceof RangeError || /memory|allocation/i.test(String(err?.message));
      scope.postMessage({
        type: 'error',
        code: err?.code ?? (isMem ? 'memory' : 'generic'),
        message: String(err?.message ?? e),
      });
    }
  };
}
