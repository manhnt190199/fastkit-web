---
title: "Tạo mã QR chuyển khoản VietQR miễn phí | FastKit"
description: "Tạo mã VietQR chuyển khoản cho mọi ngân hàng Việt Nam, kèm sẵn số tiền và nội dung. Tải ảnh PNG để in hoặc gửi. Không lưu số tài khoản của bạn."
h1: "Tạo mã QR chuyển khoản VietQR"
lead: "Chọn ngân hàng, nhập số tài khoản, thêm số tiền và nội dung nếu muốn — mã VietQR hiện ngay để người khác quét bằng ứng dụng ngân hàng. Tải ảnh PNG có kèm thông tin để in dán quầy."
faq:
  - q: "VietQR là gì?"
    a: "VietQR là chuẩn mã QR chuyển khoản nhanh 24/7 do NAPAS cùng các ngân hàng Việt Nam xây dựng trên chuẩn quốc tế EMVCo. Một mã có thể quét bằng ứng dụng của hầu hết ngân hàng và một số ví điện tử."
  - q: "Mã QR có chứa tên chủ tài khoản không?"
    a: "Không. Mã chỉ chứa mã ngân hàng (BIN), số tài khoản, số tiền và nội dung. Tên người nhận do ngân hàng tra cứu và hiển thị trong ứng dụng; tên bạn nhập ở đây chỉ được in kèm trên ảnh tải về."
  - q: "Vì sao nội dung chuyển khoản bị bỏ dấu?"
    a: "Nhiều ứng dụng ngân hàng không nhận chữ có dấu hoặc ký tự đặc biệt trong nội dung, và dữ liệu trong mã phải là ký tự ASCII để mã kiểm tra (CRC) tính đúng. Công cụ tự bỏ dấu, bỏ ký tự đặc biệt và giới hạn 50 ký tự."
  - q: "Mã có hết hạn không?"
    a: "Không. Đây là mã cố định theo số tài khoản; mã có số tiền vẫn dùng lại được. Muốn đổi số tiền hoặc nội dung, hãy tạo mã mới."
  - q: "Số tài khoản của tôi có bị lưu hay gửi đi đâu không?"
    a: "Không. Mã QR được tạo ngay trên trình duyệt, không gửi lên máy chủ, không lưu lại sau khi bạn đóng trang."
---

## Cách dùng

1. Gõ tên ngân hàng vào ô tìm kiếm (gõ không dấu được, ví dụ “vietcom”, “mb”) rồi chọn ngân hàng hoặc ví nhận tiền.
2. Nhập số tài khoản (6–19 chữ số) hoặc chọn **Số thẻ** nếu nhận bằng số thẻ ATM.
3. Thêm số tiền và nội dung nếu muốn người chuyển không phải gõ lại. Để trống số tiền thì người chuyển tự nhập.
4. Mã QR hiện ngay bên cạnh. Bấm **Tải ảnh PNG** để lưu ảnh có kèm tên ngân hàng, số tài khoản, tên chủ tài khoản và số tiền.

## Cấu trúc một mã VietQR

Dữ liệu trong mã là một chuỗi gồm các trường nối tiếp, mỗi trường có mã trường, độ dài và giá trị. Bạn có thể mở mục **Chuỗi dữ liệu trong mã QR** để tự kiểm tra:

| Trường | Ý nghĩa |
|---|---|
| 00, 01 | Phiên bản và loại mã: 11 là mã tĩnh, 12 là mã có số tiền |
| 38 | Định danh NAPAS (A000000727), mã BIN ngân hàng, số tài khoản, dịch vụ chuyển tới tài khoản hoặc thẻ |
| 53, 54 | Đơn vị tiền (704 là VND) và số tiền |
| 58, 62 | Quốc gia (VN) và nội dung chuyển khoản |
| 63 | Mã kiểm tra CRC16 để phát hiện dữ liệu bị sai |

## An toàn khi dùng mã QR chuyển khoản

- **Luôn kiểm tra tên người nhận** hiển thị trên ứng dụng ngân hàng trước khi bấm xác nhận, vì mã QR không chứa tên.
- Với mã dán ở quầy, thỉnh thoảng kiểm tra xem có ai dán đè mã khác lên không.
- Không quét mã QR lạ được gửi kèm lời đề nghị nhận tiền, hoàn tiền hay trúng thưởng.
- Danh sách ngân hàng không dùng logo; nếu ngân hàng của bạn đổi tên, hãy tìm theo tên cũ hoặc mã BIN.

Cần ghi số tiền bằng chữ trên phiếu thu? Dùng [Đọc số thành chữ](/doc-so-thanh-chu).
