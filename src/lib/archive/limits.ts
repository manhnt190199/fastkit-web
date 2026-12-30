/** Giới hạn riêng cho file nén (bổ sung LIMITS chung trong src/config/limits.ts). */
import { LIMITS } from '@/config/limits';

export const ARCHIVE_LIMITS = {
  /** Tổng dung lượng giải nén tối đa mỗi lần (chống zip bomb). */
  maxUnzippedBytes: LIMITS.maxUnzippedBytes,
  /** Số mục tối đa đọc từ một file nén (chống archive có hàng triệu mục rỗng). */
  maxEntries: 10_000,
  /** Thời gian tối đa cho một thao tác (giải nén / đóng gói lại file lớn có thể lâu). */
  timeoutMs: LIMITS.workerTimeoutMs * 3,
} as const;
