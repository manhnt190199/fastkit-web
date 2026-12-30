/**
 * Worker xử lý file nén: mở (liệt kê), giải nén từng file theo yêu cầu (lười — không giải nén cả archive lúc mở),
 * đóng gói lại thành ZIP / TAR.GZ. Giữ trạng thái giữa các yêu cầu (archive nằm sẵn trong bộ nhớ WebAssembly).
 * libarchive (WebAssembly, tự host qua Vite — không CDN) chỉ được nạp khi cần.
 */
import { ARCHIVE_LIMITS } from './limits';
import { ArchiveError, bindLibarchive, LaArchive, type LaApi, type LaModule, type RawEntry } from './engine';
import { ArchiveLimitError, gunzipHead, gunzipLimited, looksLikeTar, parseGzipHeader } from './gzip';
import { safePath, baseName } from './paths';
import { tgzSink, zipSink, type PackSink } from './pack';
import type { ArchiveRequest, ArchiveResponse, EntryInfo, ExtractedFile, OpenResult } from './protocol';

const scope = self as unknown as DedicatedWorkerGlobalScope;

let apiPromise: Promise<LaApi> | null = null;
function loadLibarchive(): Promise<LaApi> {
  apiPromise ??= (async () => {
    const [{ default: factory }, { default: wasmUrl }] = await Promise.all([
      import('libarchive.js/src/webworker/wasm-gen/libarchive.js'),
      import('libarchive.js/dist/libarchive.wasm?url'),
    ]);
    const errs: string[] = [];
    const mod = (await factory({
      // Đường dẫn .wasm do Vite cấp (cùng origin, /_astro/…) — không tải từ nơi khác.
      locateFile: () => wasmUrl,
      print: () => {},
      printErr: (...t: unknown[]) => errs.push(t.join(' ')),
    })) as LaModule;
    return bindLibarchive(mod, errs);
  })();
  return apiPromise;
}

type State =
  | { mode: 'libarchive'; arch: LaArchive; entries: Map<number, EntryInfo> }
  | { mode: 'gzip'; file: File; entry: EntryInfo }
  | null;
let state: State = null;

function reset(): void {
  if (state?.mode === 'libarchive') state.arch.dispose();
  state = null;
}

function toInfo(e: RawEntry): EntryInfo {
  return { index: e.index, path: safePath(e.path, `file-${e.index + 1}`), size: e.size, encrypted: e.encrypted };
}

async function open(file: File, kind: string): Promise<OpenResult> {
  reset();
  if (kind === 'gz') {
    const head = await gunzipHead(file, 512);
    if (!looksLikeTar(head)) {
      // .gz chứa một file đơn: tên gốc lấy từ header gzip, nếu không có thì bỏ đuôi .gz của tên file.
      const hdr = parseGzipHeader(new Uint8Array(await file.slice(0, 4096).arrayBuffer()));
      if (!hdr) throw new ArchiveError('corrupt', 'bad gzip header');
      const fallback = baseName(file.name).replace(/\.(gz|gzip)$/i, '') || 'file';
      // ISIZE (4 byte cuối) = dung lượng gốc mod 2^32 — chỉ để hiển thị, giới hạn thật được kiểm tra khi giải nén.
      const tail = new Uint8Array(await file.slice(Math.max(0, file.size - 4)).arrayBuffer());
      const isize = tail.length === 4 ? (tail[0]! | (tail[1]! << 8) | (tail[2]! << 16) | (tail[3]! << 24)) >>> 0 : -1;
      const entry: EntryInfo = { index: 0, path: safePath(baseName(hdr.name, fallback), fallback), size: isize, encrypted: false };
      state = { mode: 'gzip', file, entry };
      return { mode: 'gzip', entries: [entry], encrypted: false, truncated: false, skipped: 0, partialError: null };
    }
  }
  const api = await loadLibarchive();
  const arch = new LaArchive(api, new Uint8Array(await file.arrayBuffer()));
  try {
    const l = arch.list(ARCHIVE_LIMITS.maxEntries);
    const files = l.entries.filter((e) => e.type === 'file').map(toInfo);
    const skipped = l.entries.filter((e) => e.type === 'link' || e.type === 'other').length;
    state = { mode: 'libarchive', arch, entries: new Map(files.map((f) => [f.index, f])) };
    return { mode: 'libarchive', entries: files, encrypted: l.encrypted, truncated: l.truncated, skipped, partialError: l.partialError };
  } catch (e) {
    arch.dispose();
    if (e instanceof ArchiveError && e.code === 'unsupported' && (kind === 'bz2' || kind === 'xz' || kind === 'gz')) {
      throw new ArchiveError('singleCompressed', e.message);
    }
    throw e;
  }
}

async function forEachEntry(
  indices: number[] | null,
  password: string | null,
  onEntry: (info: EntryInfo, data: Uint8Array) => void,
  progress: (v: number) => void,
): Promise<void> {
  if (!state) throw new ArchiveError('corrupt', 'no archive open');
  if (state.mode === 'gzip') {
    const data = await gunzipLimited(state.file, ARCHIVE_LIMITS.maxUnzippedBytes, { onProgress: progress }).catch((e) => {
      if (e instanceof ArchiveLimitError) throw new ArchiveError('tooBig', 'gzip output limit');
      throw new ArchiveError('corrupt', String((e as Error)?.message ?? e));
    });
    onEntry({ ...state.entry, size: data.length }, data);
    return;
  }
  const { arch, entries } = state;
  const wanted = indices ? new Set(indices.filter((i) => entries.has(i))) : new Set(entries.keys());
  // Kiểm tra tổng dung lượng khai báo trước khi bắt đầu (engine kiểm tra lại khi đọc từng mục).
  let declared = 0;
  for (const i of wanted) declared += Math.max(0, entries.get(i)?.size ?? 0);
  if (declared > ARCHIVE_LIMITS.maxUnzippedBytes) throw new ArchiveError('tooBig', 'declared size over limit');
  let done = 0;
  arch.extract(
    wanted,
    password,
    { maxTotalBytes: ARCHIVE_LIMITS.maxUnzippedBytes },
    (raw, data) => {
      const info = entries.get(raw.index) ?? toInfo(raw);
      onEntry(info, data);
      done += data.length;
      progress(declared ? done / declared : 1);
    },
    ARCHIVE_LIMITS.maxEntries + 1,
  );
}

async function handle(req: ArchiveRequest, progress: (v: number) => void): Promise<{ result: unknown; transfer?: Transferable[] }> {
  switch (req.op) {
    case 'open':
      return { result: await open(req.file, req.kind) };
    case 'extract': {
      const out: ExtractedFile[] = [];
      await forEachEntry(req.indices, req.password, (info, data) => out.push({ index: info.index, data }), progress);
      return { result: out, transfer: out.map((f) => f.data.buffer) };
    }
    case 'pack': {
      const sink: PackSink = req.format === 'zip' ? zipSink(req.level) : tgzSink(req.level);
      let count = 0;
      await forEachEntry(
        req.indices,
        req.password,
        (info, data) => {
          sink.add(info.path, data);
          count++;
        },
        progress,
      );
      if (!count) throw new ArchiveError('corrupt', 'nothing to pack');
      const type = req.format === 'zip' ? 'application/zip' : 'application/gzip';
      return { result: new Blob(sink.finish() as BlobPart[], { type }) };
    }
  }
}

scope.onmessage = async (ev: MessageEvent<ArchiveRequest>) => {
  const req = ev.data;
  const post = (m: ArchiveResponse, transfer: Transferable[] = []) => scope.postMessage(m, transfer);
  try {
    const { result, transfer } = await handle(req, (value) => post({ id: req.id, type: 'progress', value }));
    post({ id: req.id, type: 'done', result }, transfer ?? []);
  } catch (e) {
    const err = e as { code?: string; message?: string };
    const msg = String(err?.message ?? e);
    const isMem = e instanceof RangeError || /memory|allocation|oom/i.test(msg);
    post({ id: req.id, type: 'error', code: err?.code ?? (isMem ? 'memory' : 'corrupt'), message: msg.slice(0, 300) });
  }
};
