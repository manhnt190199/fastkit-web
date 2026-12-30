/** Worker chuyển đổi font (giải nén/nén có thể tốn thời gian với font CJK lớn). */
import { exposeTask } from '@/lib/worker-client';
import { convertFont, type ConvertResult, type FontTarget } from './convert';

export interface FontJob {
  file: File;
  kind: string;
  target: FontTarget;
}

exposeTask<FontJob, ConvertResult>(async ({ file, kind, target }) => {
  const res = await convertFont(new Uint8Array(await file.arrayBuffer()), kind, target);
  return { result: res, transfer: [res.data.buffer] };
});
