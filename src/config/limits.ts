/**
 * Giới hạn xử lý phía trình duyệt. Mục đích: tránh làm treo/crash tab của người dùng
 * (file quá lớn, ảnh "bom" pixel, zip bomb) và báo lỗi dễ hiểu thay vì im lặng.
 */
export const LIMITS = {
  /** Dung lượng tối đa mỗi file. */
  maxFileBytes: 100 * 1024 * 1024,
  /** Số file tối đa mỗi lần. */
  maxFiles: 20,
  /** Tổng dung lượng tối đa mỗi lần (tránh hết RAM trên điện thoại). */
  maxTotalBytes: 300 * 1024 * 1024,
  /** Số pixel tối đa của ảnh, kiểm tra từ header TRƯỚC khi decode. 50 MP. */
  maxImagePixels: 50_000_000,
  /** Cạnh dài tối đa của ảnh đầu ra (canvas trên Safari iOS giới hạn khoảng 16k). */
  maxCanvasSide: 16_384,
  /** Số trang PDF tối đa xử lý một lần. */
  maxPdfPages: 2000,
  /** Tổng dung lượng tối đa khi giải nén (chống zip bomb). */
  maxUnzippedBytes: 500 * 1024 * 1024,
  /** Thời gian tối đa cho một tác vụ Worker, quá thì huỷ. */
  workerTimeoutMs: 180_000,
  /** Độ dài văn bản tối đa cho công cụ văn bản (ký tự). */
  maxTextChars: 5_000_000,
} as const;
