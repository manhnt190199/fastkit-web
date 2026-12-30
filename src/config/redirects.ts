/**
 * Redirect 301 cho slug ĐÃ CÔNG BỐ nhưng buộc phải đổi (sau ngày go-live).
 * Trước go-live: cứ đổi slug trong registry, KHÔNG cần thêm ở đây (chưa trang nào được index).
 *
 * Sau khi sửa file này:
 *   pnpm run gen:redirects      → sinh deploy/nginx/fastkit/redirects.map
 *   sudo bash deploy/server/02-nginx.sh   (hoặc fastkit-apply-nginx) → áp dụng lên Nginx
 * `pnpm run check` sẽ báo lỗi nếu redirects.map chưa được sinh lại.
 *
 * File này KHÔNG được import gì (script Node đọc trực tiếp).
 */
export interface Redirect {
  /** Đường dẫn cũ, VD "/nen-hinh-anh" hoặc "/en/old-slug". */
  from: string;
  /** Đường dẫn mới, VD "/nen-anh". */
  to: string;
  /** Ngày đổi (YYYY-MM-DD), để tra cứu. */
  since: string;
}

export const REDIRECTS: Redirect[] = [
  // { from: '/vi-du-slug-cu', to: '/nen-anh', since: '2027-01-15' },
];
