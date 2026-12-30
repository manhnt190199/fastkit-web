import type { Locale } from '@/tools/registry';

/** Props mọi component công cụ (src/tools/<category>/<id>/Tool.tsx) nhận được khi mount. */
export interface ToolProps {
  toolId: string;
  locale: Locale;
  /** Khoá biến thể (VD ảnh thẻ: "3x4" | "4x6" | "2x3"), undefined nếu trang chính. */
  variant?: string;
}
