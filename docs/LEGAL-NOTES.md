# Ghi chú pháp lý — chủ site cần tự rà lại

Trang Quyền riêng tư (`src/content/pages/{vi,en}/privacy.md`) và Điều khoản (`terms.md`) được viết trung thực theo
cách FastKit **đang** hoạt động. Đây không phải tư vấn pháp lý. Trước go-live, hãy tự rà (hoặc nhờ người có chuyên
môn rà) theo quy định hiện hành, gồm:

- Luật Bảo vệ dữ liệu cá nhân (Luật số 91/2025/QH15, hiệu lực từ 01/01/2026) và các văn bản hướng dẫn;
  Nghị định 13/2023/NĐ-CP (phần còn hiệu lực).
- Luật An ninh mạng và các quy định về lưu trữ nhật ký (log) nếu có.
- Quy định về thông tin trên website (thông tin chủ sở hữu/liên hệ) nếu áp dụng.

## Những điểm cần cập nhật chính sách nếu thay đổi

| Nếu bạn… | Cần |
|---|---|
| Thêm analytics (Umami, Plausible, Google Analytics…) | Cập nhật mục 4; nếu dùng cookie/định danh → cần cơ chế xin đồng ý trước |
| Thêm quảng cáo | Cập nhật chính sách; quảng cáo cá nhân hoá cần đồng ý; giữ vị trí quảng cáo dưới kết quả |
| Đổi thời gian giữ log Nginx (`/etc/logrotate.d/nginx`, mặc định 14 ngày) | Sửa mục 3 |
| Đặt Cloudflare phía trước | Thêm Cloudflare là bên xử lý dữ liệu kỹ thuật (IP, log) |
| Thêm tính năng gửi dữ liệu lên server (form liên hệ, tài khoản…) | Viết lại chính sách; đánh giá tác động xử lý dữ liệu cá nhân |

## Thông tin cần điền

- Email liên hệ: biến `PUBLIC_CONTACT_EMAIL` trong `.env` (hiện ở trang Giới thiệu, Quyền riêng tư).
- Thông tin chủ sở hữu (tên cá nhân/tổ chức) nếu muốn/được yêu cầu: thêm vào `about.md`.
