/** Nén nhiều file thành ZIP trong Worker (fflate, ghi theo luồng: đọc + nén từng file một). */
import { exposeTask } from '@/lib/worker-client';
import { zipSink } from '@/lib/archive/pack';

export interface ZipInput {
  files: { file: File; path: string }[];
  level: number;
}

exposeTask<ZipInput, Blob>(async ({ files, level }, progress) => {
  const sink = zipSink(level);
  const total = files.reduce((a, f) => a + f.file.size, 0) || 1;
  let done = 0;
  for (const f of files) {
    const data = new Uint8Array(await f.file.arrayBuffer());
    sink.add(f.path, data, f.file.lastModified);
    done += f.file.size;
    progress(done / total);
  }
  return { result: new Blob(sink.finish() as BlobPart[], { type: 'application/zip' }) };
});
