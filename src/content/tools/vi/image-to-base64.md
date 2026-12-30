---
title: "Chuyển ảnh sang Base64, Data URL online | FastKit"
description: "Chuyển ảnh PNG, JPG, SVG, WebP, GIF sang chuỗi Base64, Data URL, CSS background-image, thẻ img hoặc Markdown. Sao chép một chạm, không tải ảnh lên."
h1: "Chuyển ảnh sang Base64"
lead: "Nhúng icon, logo nhỏ thẳng vào HTML, CSS, email hay JSON mà không cần file ảnh riêng. Chọn ảnh, chọn dạng mã, bấm sao chép."
faq:
  - q: "Base64 làm ảnh nặng hơn bao nhiêu?"
    a: "Base64 dùng 4 ký tự cho mỗi 3 byte, nên chuỗi dài hơn file gốc khoảng 33% (chưa tính nén gzip của máy chủ)."
  - q: "Khi nào nên nhúng ảnh bằng Base64?"
    a: "Phù hợp với ảnh rất nhỏ như icon, ảnh trong email HTML, ảnh mẫu trong tài liệu. Ảnh lớn nên để file riêng để trình duyệt lưu đệm và tải song song."
  - q: "Data URL và Base64 thuần khác nhau thế nào?"
    a: "Data URL có thêm phần đầu “data:image/png;base64,” để trình duyệt biết loại file; dùng được ngay trong src của thẻ img hoặc url() của CSS. Base64 thuần chỉ là chuỗi mã hoá, thường dùng trong API, JSON."
  - q: "Giới hạn dung lượng là bao nhiêu?"
    a: "Tối đa 5 MB mỗi ảnh để trang không bị chậm. Ảnh lớn hơn nên nén trước."
---

## Cách dùng

1. Chọn hoặc kéo thả một ảnh (tối đa 5 MB).
2. Chọn dạng đầu ra: **Data URL**, **Base64 thuần**, **CSS background**, **Thẻ img** hoặc **Markdown**.
3. Bấm **Sao chép**, hoặc **Tải về .txt** nếu chuỗi quá dài.

## Ví dụ sử dụng

- HTML: `<img src="data:image/png;base64,...">`
- CSS: `background-image: url("data:image/svg+xml;base64,...");`
- JSON gửi qua API: dùng Base64 thuần trong một trường văn bản.

Với SVG, công cụ mã hoá nguyên văn file. Thẻ `<img>` được tạo sẵn có `width` và `height` để trang không bị nhảy bố cục khi tải.

## Lưu ý

- Ô kết quả chỉ hiển thị một phần nếu chuỗi rất dài; nút Sao chép và Tải về luôn lấy đủ.
- Ảnh trên 10 KB sẽ có cảnh báo cân nhắc; trên 100 KB nên dùng [Nén ảnh](/nen-anh) trước.
- Cần mã hoá văn bản thay vì ảnh? Dùng [Mã hoá Base64](/ma-hoa-base64).
