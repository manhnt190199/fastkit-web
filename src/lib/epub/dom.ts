/**
 * Bộ phân tích cho trình duyệt: DOMParser tạo tài liệu "trơ" (không có browsing context → không chạy script,
 * không tải ảnh/CSS/font). Tài liệu này KHÔNG được gắn vào trang; ./read.ts chỉ duyệt nút để lấy chữ.
 */
import type { ParseFn, XDoc } from './read';

export const browserParse: ParseFn = (text, type) => {
  try {
    const doc = new DOMParser().parseFromString(text, type);
    // XML sai cú pháp: trình duyệt trả về tài liệu có phần tử <parsererror>
    if (type !== 'text/html' && doc.getElementsByTagName('parsererror').length > 0) return null;
    return doc as unknown as XDoc;
  } catch {
    return null;
  }
};
