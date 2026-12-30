---
title: "Mã hoá, giải mã Base64 online cho văn bản, file | FastKit"
description: "Mã hoá và giải mã Base64 đúng UTF-8 tiếng Việt, hỗ trợ URL-safe, bỏ padding. Đổi file sang Base64, Data URL và ngược lại. Miễn phí, xử lý trên máy bạn."
h1: "Mã hoá, giải mã Base64"
lead: "Chuyển văn bản hoặc file sang Base64 và ngược lại ngay trong trình duyệt. Tiếng Việt có dấu được mã hoá đúng chuẩn UTF-8."
faq:
  - q: "Vì sao Base64 của tiếng Việt ở một số công cụ khác bị lỗi?"
    a: "Hàm btoa của trình duyệt chỉ nhận ký tự Latin-1 nên báo lỗi hoặc sai với chữ có dấu. FastKit chuyển văn bản sang byte UTF-8 trước rồi mới mã hoá, nên “đ” luôn ra “xJE=” và giải mã lại đúng."
  - q: "URL-safe Base64 là gì?"
    a: "Là biến thể dùng “-” và “_” thay cho “+” và “/”, thường đi kèm bỏ dấu “=” cuối, để chuỗi đặt được trong URL, tên file hay JWT. Khi giải mã, công cụ tự nhận cả hai kiểu, có hoặc không có padding."
  - q: "Giải mã Base64 ra file có an toàn không?"
    a: "Công cụ nhận dạng loại file bằng chữ ký byte ở đầu dữ liệu để đặt đúng đuôi, và chỉ xem trước ảnh PNG, JPG, WebP, GIF. Nội dung khác như SVG, HTML chỉ được tải về, không bao giờ được mở trực tiếp trên trang."
  - q: "File có bị tải lên máy chủ không?"
    a: "Không. File được đọc và mã hoá ngay trên máy bạn, không gửi đi đâu. Giới hạn 10 MB mỗi file để trình duyệt không bị quá tải."
  - q: "Vì sao báo “không phải văn bản UTF-8”?"
    a: "Chuỗi Base64 hợp lệ nhưng dữ liệu bên trong là nhị phân, ví dụ ảnh hoặc PDF. Hãy chuyển sang thẻ “File” và dùng mục “Base64 → File” để tải về."
---

## Cách dùng

### Thẻ Văn bản

1. Chọn **Mã hoá** hoặc **Giải mã**.
2. Khi mã hoá, có thể bật **URL-safe** và **Bỏ dấu = ở cuối**.
3. Dán nội dung vào ô nhập — kết quả hiện ngay. Khi giải mã, dấu cách và xuống dòng được tự bỏ qua; chuỗi có tiền tố `data:...;base64,` cũng dùng được.
4. Bấm **Dùng kết quả làm đầu vào** để đảo chiều kiểm tra nhanh.

### Thẻ File

- **File → Base64**: chọn file bất kỳ (tối đa 10 MB), nhận chuỗi Base64 thuần hoặc Data URL có sẵn loại MIME.
- **Base64 → File**: dán chuỗi, bấm **Giải mã thành file**, xem loại file nhận dạng được, dung lượng, rồi tải về.

## Base64 dùng để làm gì?

- Nhúng ảnh nhỏ, icon vào CSS, HTML hoặc email dưới dạng Data URL.
- Gửi dữ liệu nhị phân qua JSON, API hay biến môi trường chỉ chấp nhận văn bản.
- Đọc phần payload của JWT, chuỗi cấu hình được mã hoá.

## Lưu ý quan trọng

- **Base64 không phải mã hoá bảo mật.** Ai cũng giải mã được, đừng dùng nó để giấu mật khẩu.
- Dữ liệu sau khi mã hoá lớn hơn bản gốc khoảng 33%.
- Ô kết quả chỉ hiển thị một phần với chuỗi rất dài, còn nút Sao chép và Tải về luôn lấy đầy đủ.
- Cần mã hoá ký tự đặc biệt trong đường dẫn thay vì Base64? Dùng [Mã hoá URL](/ma-hoa-url).
