/** Worker chạy regex của người dùng: nếu bị backtracking thảm hoạ, luồng chính chỉ cần terminate worker. */
import { exposeTask } from '@/lib/worker-client';
import { runRegexTask, type RegexTask, type RegexTaskResult } from './regex';

exposeTask<RegexTask, RegexTaskResult>(async (task) => ({ result: runRegexTask(task) }));
