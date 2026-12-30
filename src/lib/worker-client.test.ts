import { afterEach, describe, expect, it, vi } from 'vitest';
import { runWorker, WorkerTaskError } from './worker-client';

class FakeWorker {
  created = 0;
  posted = 0;
  terminated = 0;
  throwOnPost: unknown = null;
  onmessage: ((ev: { data: unknown }) => void) | null = null;
  onerror: unknown = null;
  onmessageerror: unknown = null;
  postMessage() {
    this.posted++;
    if (this.throwOnPost) throw this.throwOnPost;
  }
  terminate() {
    this.terminated++;
  }
  emit(data: unknown) {
    this.onmessage?.({ data });
  }
}

const start = <T,>(w: FakeWorker, opts: Parameters<typeof runWorker>[3]) => {
  const p = runWorker<T>(
    () => {
      w.created++;
      return w as unknown as Worker;
    },
    {},
    [],
    opts,
  );
  const state: { v: string; err?: WorkerTaskError } = { v: 'pending' };
  p.then(
    () => (state.v = 'resolved'),
    (e: WorkerTaskError) => {
      state.v = 'rejected';
      state.err = e;
    },
  );
  return { p, state };
};

describe('runWorker', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('tín hiệu đã huỷ từ trước → từ chối ngay "aborted", không tạo/gửi worker (không chờ tới timeout)', async () => {
    vi.useFakeTimers();
    const w = new FakeWorker();
    const ac = new AbortController();
    ac.abort();
    const { state } = start(w, { signal: ac.signal, timeoutMs: 60_000 });
    await vi.advanceTimersByTimeAsync(1);
    expect(state.v).toBe('rejected');
    expect(state.err).toBeInstanceOf(WorkerTaskError);
    expect(state.err!.code).toBe('aborted');
    expect(w.created + w.posted).toBe(0);
  });

  it('postMessage ném lỗi (DataCloneError) → từ chối ngay và terminate worker', async () => {
    vi.useFakeTimers();
    const w = new FakeWorker();
    w.throwOnPost = new DOMException('could not be cloned', 'DataCloneError');
    const { state } = start(w, { timeoutMs: 60_000 });
    await vi.advanceTimersByTimeAsync(1);
    expect(state.v).toBe('rejected');
    expect(state.err!.code).toBe('generic');
    expect(state.err!.message).toContain('could not be cloned');
    expect(w.terminated).toBe(1);
    // Không còn hẹn giờ treo: hết timeout cũng không terminate/reject lần nữa
    await vi.advanceTimersByTimeAsync(61_000);
    expect(w.terminated).toBe(1);
  });

  it('postMessage hết bộ nhớ → mã "memory"', async () => {
    const w = new FakeWorker();
    w.throwOnPost = new RangeError('Array buffer allocation failed');
    await expect(start(w, {}).p).rejects.toMatchObject({ code: 'memory' });
    expect(w.terminated).toBe(1);
  });

  it('luồng bình thường: tiến độ, kết quả, terminate một lần', async () => {
    const w = new FakeWorker();
    const seen: number[] = [];
    const { p } = start<number>(w, { onProgress: (v) => seen.push(v) });
    w.emit({ type: 'progress', value: 0.5 });
    w.emit({ type: 'done', result: 42 });
    w.emit({ type: 'error', message: 'late' });
    await expect(p).resolves.toBe(42);
    expect(seen).toEqual([0.5]);
    expect(w.posted).toBe(1);
    expect(w.terminated).toBe(1);
  });
});
