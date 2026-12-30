---
title: "Tạo mã QR miễn phí: link, Wi-Fi, danh thiếp | FastKit"
description: "Tạo mã QR cho đường link, văn bản, Wi-Fi, danh thiếp vCard, email, SMS, số điện thoại; chỉnh màu, mức sửa lỗi, viền; tải PNG hoặc SVG miễn phí."
h1: "Tạo mã QR"
lead: "Chọn loại nội dung, nhập thông tin và nhận ngay mã QR để in lên tờ rơi, danh thiếp, bàn quán hay dán cửa hàng. Tải ảnh PNG hoặc file SVG sắc nét khi phóng to."
faq:
  - q: "Mã QR tạo ở đây có hết hạn không?"
    a: "Không. Đây là mã QR tĩnh: nội dung nằm ngay trong mã, không đi qua máy chủ trung gian nào nên không có hạn dùng và không bị theo dõi lượt quét."
  - q: "Mã QR Wi-Fi có an toàn không?"
    a: "Mật khẩu Wi-Fi nằm nguyên văn trong mã, ai quét được đều xem được. Chỉ dán mã ở nơi bạn sẵn sàng chia sẻ mật khẩu, ví dụ mạng dành cho khách."
  - q: "Nên chọn mức sửa lỗi nào?"
    a: "M phù hợp đa số trường hợp. Chọn Q hoặc H nếu mã in trên bề mặt dễ bẩn, xước. Mức càng cao mã càng dày, nên in kích thước lớn hơn."
  - q: "Tôi muốn tạo mã QR nhận chuyển khoản ngân hàng?"
    a: "Hãy dùng công cụ Tạo mã QR chuyển khoản (VietQR) để mã chứa đúng ngân hàng, số tài khoản và số tiền theo chuẩn NAPAS."
---

## Cách dùng

1. Chọn loại: **Liên kết**, **Văn bản**, **Wi-Fi**, **Danh thiếp**, **Email**, **SMS** hoặc **Điện thoại**.
2. Nhập nội dung. Liên kết thiếu "https://" sẽ được tự thêm.
3. Tuỳ chỉnh mức sửa lỗi, kích thước ảnh, màu mã, màu nền và viền trắng (quiet zone).
4. Bấm **Tải PNG** để dùng trên web, mạng xã hội; **Tải SVG** để in khổ lớn mà không vỡ hình.

## Định dạng dữ liệu trong mã

- **Wi-Fi**: `WIFI:T:WPA;S:tên mạng;P:mật khẩu;;` — các ký tự `\ ; , : "` được thêm dấu `\` phía trước theo quy ước mà camera iOS, Android đọc được.
- **Danh thiếp**: chuẩn vCard 3.0 (họ, tên, công ty, điện thoại, email, website, địa chỉ); quét xong có thể lưu thẳng vào danh bạ.
- **Email**: `mailto:` kèm tiêu đề, nội dung đã mã hoá; **SMS**: `SMSTO:số:nội dung`; **Điện thoại**: `tel:số`.

Dung lượng tối đa của mã QR là 2.953 byte ở mức L (khoảng 1.273 byte ở mức H); chữ tiếng Việt có dấu chiếm 2–3 byte mỗi ký tự.

## Lưu ý

- Luôn quét thử bằng vài điện thoại trước khi in số lượng lớn.
- Giữ tương phản cao (mã đậm trên nền sáng) và viền trắng ít nhất 4 ô; mã đảo màu nhiều ứng dụng không đọc được.
- Mã được tạo trên trình duyệt, nội dung không gửi đi đâu. Nhận tiền chuyển khoản? Dùng [Tạo mã QR chuyển khoản](/tao-ma-qr-chuyen-khoan). Cần mã vạch sản phẩm? Xem [Tạo mã vạch](/tao-ma-vach).
