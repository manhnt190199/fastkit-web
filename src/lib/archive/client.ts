/**
 * Phía giao diện: một phiên làm việc với một file nén, chạy trong archive.worker.ts (giữ worker sống giữa các thao tác
 * để giải nén từng file theo yêu cầu). Mỗi yêu cầu có timeout; quá giờ / lỗi nghiêm trọng → huỷ worker, phiên kết thúc.
 */
import type { ArchiveRequest, ArchiveResponse, ExtractedFile, OpenResult, PackOptions } from './protocol';
import { ARCHIVE_LIMITS } from './limits';

export class ArchiveTaskError extends Error {
  constructor(
    message: string,
    public code: string,
  ) {
    super(message);
  }
}

type Pending = {
  resolve: (v: unknown) => void;
  reject: (e: Error) => void;
  onProgress?: (v: number) => void;
  timer: ReturnType<typeof setTimeout>;
};

type DistributiveOmit<T, K extends keyof never> = T extends unknown ? Omit<T, K> : never;

export class ArchiveSession {
  private worker: Worker | null;
  private seq = 0;
  private pending = new Map<number, Pending>();

  constructor() {
    this.worker = new Worker(new URL('./archive.worker.ts', import.meta.url), { type: 'module' });
    this.worker.onmessage = (ev: MessageEvent<ArchiveResponse>) => {
      const m = ev.data;
      const p = this.pending.get(m.id);
      if (!p) return;
      if (m.type === 'progress') {
        p.onProgress?.(m.value);
        return;
      }
      clearTimeout(p.timer);
      this.pending.delete(m.id);
      if (m.type === 'done') p.resolve(m.result);
      else p.reject(new ArchiveTaskError(m.message, m.code));
    };
    this.worker.onerror = (ev) => {
      ev.preventDefault();
      this.fail(new ArchiveTaskError(ev.message || 'worker error', /memory/i.test(ev.message ?? '') ? 'memory' : 'corrupt'));
    };
    this.worker.onmessageerror = () => this.fail(new ArchiveTaskError('message error', 'corrupt'));
  }

  get alive(): boolean {
    return this.worker !== null;
  }

  private fail(err: Error): void {
    for (const p of this.pending.values()) {
      clearTimeout(p.timer);
      p.reject(err);
    }
    this.pending.clear();
    this.dispose();
  }

  private call<T>(req: DistributiveOmit<ArchiveRequest, 'id'>, onProgress?: (v: number) => void): Promise<T> {
    const w = this.worker;
    if (!w) return Promise.reject(new ArchiveTaskError('closed', 'closed'));
    const id = ++this.seq;
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => this.fail(new ArchiveTaskError('timeout', 'timeout')), ARCHIVE_LIMITS.timeoutMs);
      this.pending.set(id, { resolve: resolve as (v: unknown) => void, reject, onProgress, timer });
      w.postMessage({ ...req, id });
    });
  }

  open(file: File, kind: string): Promise<OpenResult> {
    return this.call<OpenResult>({ op: 'open', file, kind });
  }

  extract(indices: number[], password: string | null, onProgress?: (v: number) => void): Promise<ExtractedFile[]> {
    return this.call<ExtractedFile[]>({ op: 'extract', indices, password }, onProgress);
  }

  pack(opts: PackOptions, onProgress?: (v: number) => void): Promise<Blob> {
    return this.call<Blob>({ op: 'pack', ...opts }, onProgress);
  }

  /** Huỷ worker (giải phóng bộ nhớ chứa file nén). */
  dispose(): void {
    this.worker?.terminate();
    this.worker = null;
  }
}
