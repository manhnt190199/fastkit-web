---
title: "Tạo favicon.ico và icon website miễn phí | FastKit"
description: "Tạo favicon.ico nhiều cỡ (16, 32, 48 px), apple-touch-icon, icon Android 192/512 px và web manifest từ một ảnh PNG, JPG hoặc SVG. Có sẵn đoạn HTML."
h1: "Tạo favicon cho website"
lead: "Từ một logo hoặc ảnh vuông, tạo đủ bộ icon cho trình duyệt, iPhone và Android chỉ trong vài giây. Tải file .zip, dán đoạn HTML vào trang là xong."
faq:
  - q: "Bộ favicon gồm những file nào?"
    a: "favicon.ico (chứa 3 cỡ 16, 32, 48 px), favicon-16x16.png, favicon-32x32.png, favicon-48x48.png, apple-touch-icon.png (180 px), android-chrome-192x192.png, android-chrome-512x512.png, site.webmanifest và một file chứa đoạn HTML."
  - q: "Nên dùng ảnh gốc thế nào?"
    a: "Ảnh vuông từ 512 px trở lên hoặc file SVG. Logo nên đơn giản, ít chi tiết vì ở cỡ 16 px các nét nhỏ sẽ bị mất."
  - q: "Vì sao apple-touch-icon có nền dù tôi chọn trong suốt?"
    a: "iPhone hiển thị vùng trong suốt của icon thành màu đen. Công cụ tự thêm nền (trắng, hoặc màu bạn chọn) cho riêng file này."
  - q: "File SVG có an toàn không?"
    a: "SVG chỉ được nạp dưới dạng ảnh rồi vẽ thành điểm ảnh, script bên trong không chạy. File không được gửi lên mạng."
---

## Cách dùng

1. Thả logo (PNG, SVG, JPG, WebP…) vào khung phía trên.
2. Chỉnh **Khoảng đệm** nếu logo sát mép, chọn **Nền** trong suốt hoặc màu, **Bo góc nền** nếu muốn.
3. Xem trước icon lớn và icon thật trên tab trình duyệt.
4. Bấm **Tạo bộ favicon**, rồi **Tải bộ favicon (.zip)**.
5. Giải nén vào thư mục gốc của website và dán đoạn HTML vào thẻ `<head>`.

## File favicon.ico được tạo thế nào?

File .ico là một “hộp” chứa nhiều ảnh cùng lúc. FastKit nhúng ba ảnh PNG 16, 32 và 48 px vào một file .ico — kiểu này được Windows và các trình duyệt hiện đại hỗ trợ — để trình duyệt tự chọn cỡ phù hợp với màn hình. Các file PNG riêng dùng cho thẻ `<link>`, màn hình chính iPhone và Android.

## Lưu ý

- Sau khi thay favicon, trình duyệt có thể vẫn hiện icon cũ vài giờ do bộ nhớ đệm; thử mở tab ẩn danh để kiểm tra.
- Ô **Tên trang web** chỉ dùng cho file site.webmanifest, có thể để trống.
- Logo dạng vector? Có thể xuất PNG cỡ lớn trước bằng [SVG sang PNG](/svg-sang-png).
