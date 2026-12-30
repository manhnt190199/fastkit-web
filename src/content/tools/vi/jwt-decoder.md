---
title: "Giải mã JWT online – xem header, payload, hạn dùng | FastKit"
description: "Giải mã JSON Web Token: xem header, payload dạng JSON đẹp, thời điểm exp, iat, nbf theo giờ Việt Nam. Token không rời khỏi máy bạn."
h1: "Giải mã JWT (JSON Web Token)"
lead: "Dán token để đọc header, payload và biết token còn hạn hay đã hết hạn. Mọi thứ chạy ngay trên trình duyệt, token không được gửi đi đâu."
faq:
  - q: "Công cụ có kiểm tra token hợp lệ không?"
    a: "Không. Công cụ chỉ giải mã để đọc nội dung, KHÔNG xác minh chữ ký vì việc đó cần khoá bí mật hoặc khoá công khai của hệ thống phát hành token. Token giải mã được không có nghĩa là token hợp lệ hay đáng tin."
  - q: "Dán token thật vào đây có an toàn không?"
    a: "Token được xử lý hoàn toàn trên trình duyệt của bạn, không gửi lên máy chủ và không được lưu lại. Dù vậy, token còn hạn tương đương mật khẩu tạm thời, đừng dán nó vào nơi bạn không tin tưởng."
  - q: "exp, iat, nbf là gì?"
    a: "Đó là các claim thời gian tính bằng giây Unix: exp là lúc hết hạn, iat là lúc phát hành, nbf là thời điểm bắt đầu có hiệu lực. Công cụ đổi chúng sang giờ Việt Nam (UTC+7) và cho biết còn bao lâu hoặc đã qua bao lâu."
  - q: "Vì sao báo token có 5 phần?"
    a: "Đó là JWE — token đã được mã hoá nội dung, không chỉ ký. Muốn đọc phải có khoá giải mã, nên công cụ không hiển thị được."
---

## Cách dùng

1. Dán chuỗi JWT vào ô **Chuỗi JWT**. Có thể dán cả tiền tố “Bearer …”, công cụ tự bỏ.
2. Xem **Header** (thuật toán, loại token) và **Payload** (dữ liệu, claims) dưới dạng JSON đã định dạng, có nút sao chép riêng.
3. Bảng **Thời gian trong token** hiển thị exp, iat, nbf theo giờ Việt Nam kèm trạng thái: còn hạn, đã hết hạn hoặc chưa có hiệu lực.

## JWT gồm những gì?

JWT gồm ba phần nối bằng dấu chấm: `header.payload.signature`. Hai phần đầu chỉ là JSON được mã hoá Base64URL — ai cũng đọc được, không hề bí mật. Phần thứ ba là chữ ký giúp máy chủ phát hiện token bị sửa.

## Lưu ý

- **Chữ ký không được xác minh.** Đừng dựa vào công cụ này để quyết định một token có đáng tin hay không.
- Nếu header ghi `alg` là “none”, token không có chữ ký và bất kỳ ai cũng có thể sửa nội dung.
- Vì payload ai cũng đọc được, đừng đặt mật khẩu hay thông tin nhạy cảm vào JWT.
- Cần đổi một timestamp bất kỳ sang ngày giờ? Dùng [Chuyển đổi timestamp](/chuyen-doi-timestamp).
