/** Worker so sánh văn bản lớn (tránh khoá giao diện). */
import { exposeTask } from '@/lib/worker-client';
import { diffTexts, type DiffOptions, type DiffResult } from '@/lib/text/diff';

exposeTask<{ a: string; b: string; opts: DiffOptions }, DiffResult>(async ({ a, b, opts }) => ({
  result: diffTexts(a, b, opts),
}));
