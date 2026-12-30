---
title: "Chuyển đổi font TTF, OTF, WOFF, WOFF2 online | FastKit"
description: "Đổi font TTF, OTF sang WOFF, WOFF2 cho website hoặc ngược lại, kèm mã CSS @font-face. Xem tên font, độ đậm, số glyph. Xử lý trên máy, không tải lên."
h1: "Chuyển đổi font TTF, OTF, WOFF, WOFF2"
lead: "Làm website cần font WOFF2 nhẹ, còn máy tính chỉ cài được TTF/OTF. Đổi qua lại giữa các định dạng, xem thông tin font và lấy sẵn đoạn CSS @font-face — ngay trên trình duyệt."
faq:
  - q: "Có đổi được TTF sang OTF (hoặc ngược lại) không?"
    a: "Không. TTF dùng đường viền TrueType, OTF thường dùng CFF — hai cách vẽ nét chữ khác nhau. Đổi qua lại cần dựng lại toàn bộ nét chữ, không chỉ đổi đuôi file. Khi chọn “TTF / OTF”, công cụ giữ nguyên loại đường viền và tự đặt đuôi .ttf hoặc .otf cho đúng."
  - q: "Nên dùng WOFF hay WOFF2 cho website?"
    a: "WOFF2 thường nhỏ nhất và được các trình duyệt hiện nay hỗ trợ. WOFF dùng làm dự phòng cho trình duyệt rất cũ. File TTF/OTF nặng hơn nên không nên nhúng trực tiếp."
  - q: "Vì sao có lúc không chọn được WOFF2?"
    a: "Tạo WOFF2 cần bộ nén Brotli có sẵn trong trình duyệt. Nếu trình duyệt chưa hỗ trợ, công cụ sẽ báo và bạn có thể chọn WOFF hoặc thử trình duyệt khác. Đọc WOFF2 (WOFF2 → TTF) thì vẫn làm được."
  - q: "File WOFF2 tạo ra có nhỏ bằng công cụ của Google không?"
    a: "Thường lớn hơn một chút: công cụ nén Brotli toàn bộ bảng font nhưng không áp dụng phép biến đổi bảng glyph mà bộ mã hoá của Google dùng. File vẫn đúng chuẩn WOFF2."
  - q: "Đổi định dạng có thay đổi giấy phép font không?"
    a: "Không. Giấy phép đi theo font chứ không theo định dạng. Nhiều font thương mại chỉ cho cài trên máy tính và cần giấy phép riêng để nhúng lên web — hãy kiểm tra trước khi dùng."
  - q: "Font có bị tải lên máy chủ không?"
    a: "Không. Font được đọc và chuyển đổi ngay trong trình duyệt của bạn."
---

## Cách chuyển đổi font

1. Thả một hoặc nhiều file **.ttf, .otf, .woff, .woff2** vào khung phía trên.
2. Chọn **Chuyển sang**: *WOFF2*, *WOFF* hoặc *TTF / OTF*.
3. Bấm **Chuyển đổi**, xem tên font, kiểu, độ đậm, số glyph.
4. Tải từng file (hoặc cả gói .zip) và sao chép đoạn **CSS @font-face**.

## Dùng font trên website

Đặt file .woff2 cạnh file CSS rồi dán đoạn @font-face vào, sau đó dùng `font-family` như bình thường. Đoạn CSS đã có `font-display: swap` để chữ hiện ngay bằng font dự phòng trong lúc tải font. Với font tiếng Việt, hãy chắc chắn font có đủ ký tự có dấu trước khi dùng.

## Giới hạn

- Không hỗ trợ bộ sưu tập font (.ttc/.otc) — hãy tách thành từng font trước.
- Mỗi file tối đa 100 MB, tối đa 20 file mỗi lần.

Trang riêng: [TTF sang WOFF2](/ttf-sang-woff2), [WOFF sang TTF](/woff-sang-ttf), [WOFF2 sang TTF](/woff2-sang-ttf). Cần gom nhiều font gửi đi? Dùng [Nén file thành ZIP](/nen-file-zip).
