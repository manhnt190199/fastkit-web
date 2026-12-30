/** Gọi worker của bộ công cụ PDF mở rộng. Mỗi lần gọi tạo worker mới, terminate khi xong (runWorker). */
import { runWorker, type RunOptions } from '@/lib/worker-client';
import type { KitResult, KitTask } from './tasks';

export function runKitTask(task: KitTask, transfer: Transferable[], opts: RunOptions = {}): Promise<KitResult> {
  return runWorker<KitResult>(
    () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
    task,
    transfer,
    opts,
  );
}

export type { KitResult, KitTask };
