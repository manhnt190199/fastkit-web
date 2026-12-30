---
title: "Chuyển TTF sang WOFF2 online, font web nhẹ | FastKit"
description: "Đổi font TTF, OTF sang WOFF2 để website tải nhanh hơn, kèm sẵn mã CSS @font-face. Font được chuyển đổi ngay trên trình duyệt, không tải lên máy chủ."
h1: "Chuyển TTF sang WOFF2"
lead: "Font TTF nhúng thẳng lên website thường nặng hơn cần thiết. WOFF2 nén cùng font đó bằng Brotli để trang tải nhanh hơn. Thả file TTF vào, nhận WOFF2 và đoạn CSS dùng ngay."
faq:
  - q: "WOFF2 nhỏ hơn TTF bao nhiêu?"
    a: "Tuỳ font: font có nhiều glyph, nhiều bảng dữ liệu thường giảm nhiều hơn. Công cụ hiển thị dung lượng file kết quả để bạn so với file gốc."
  - q: "Chất lượng chữ có bị giảm không?"
    a: "Không. WOFF2 nén không mất dữ liệu: nét chữ, khoảng cách, bảng ký tự giữ nguyên, chỉ lớp vỏ file thay đổi."
  - q: "Có chuyển OTF sang WOFF2 được không?"
    a: "Được. Font OTF (đường viền CFF) cũng đóng gói được thành WOFF2; khi giải nén lại sẽ ra đúng file .otf."
  - q: "Vì sao trình duyệt của tôi không tạo được WOFF2?"
    a: "Tạo WOFF2 cần bộ nén Brotli của trình duyệt. Nếu trình duyệt chưa có, công cụ sẽ báo rõ — bạn có thể chọn WOFF (vẫn nhẹ hơn TTF) hoặc thử trình duyệt khác."
  - q: "File WOFF2 tạo ra có dùng được cho mọi trình duyệt không?"
    a: "File đúng chuẩn WOFF2 của W3C, các trình duyệt hiện nay đều đọc được. Nếu cần hỗ trợ trình duyệt rất cũ, tạo thêm bản WOFF làm dự phòng."
---

## Cách chuyển TTF sang WOFF2

1. Thả file **.ttf** (hoặc .otf) vào khung phía trên — **WOFF2** đã được chọn sẵn.
2. Bấm **Chuyển đổi**.
3. Kiểm tra tên font, độ đậm, số glyph rồi tải file **.woff2**.
4. Sao chép đoạn **CSS @font-face**, dán vào file CSS của website.

## Mẹo dùng WOFF2 cho website tiếng Việt

- Chỉ nhúng các độ đậm thực sự dùng (VD 400 và 700) để giảm số file phải tải.
- Kiểm tra font có đủ chữ có dấu tiếng Việt trước khi đưa lên web.
- Giữ `font-display: swap` để chữ hiện ngay bằng font dự phòng trong lúc font tải.

File WOFF2 do công cụ tạo nén toàn bộ bảng font bằng Brotli nhưng không dùng phép biến đổi bảng glyph như bộ mã hoá của Google, nên có thể lớn hơn một chút. Đổi font cũng không thay đổi giấy phép: hãy chắc chắn giấy phép cho phép nhúng lên web. Xem thêm [Chuyển đổi font](/chuyen-doi-font) hoặc chiều ngược lại [WOFF2 sang TTF](/woff2-sang-ttf).
