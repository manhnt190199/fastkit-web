/**
 * Web Worker xử lý PDF (pdf-lib) cho bộ công cụ PDF mở rộng: watermark, đánh số trang, mật khẩu, ký tên,
 * thêm chữ, thông tin tài liệu, N-up, đổi khổ giấy, xen kẽ trang, che thông tin. Logic nằm ở ./ops.ts.
 */
import { exposeTask } from '@/lib/worker-client';
import { runKitOp } from './ops';
import type { KitResult, KitTask } from './tasks';

exposeTask<KitTask, KitResult>(async (task, progress) => {
  const result = await runKitOp(task, progress);
  return { result, transfer: result.pdfs };
});
