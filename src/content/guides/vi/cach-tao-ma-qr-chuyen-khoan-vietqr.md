---
title: "Cách tạo mã QR chuyển khoản VietQR có số tiền | FastKit"
description: "Tạo mã VietQR nhận tiền cho mọi ngân hàng, kèm sẵn số tiền và nội dung, tải ảnh PNG để in dán quầy hoặc gửi khách. Cách kiểm tra mã và tránh bị tráo QR."
h1: "Cách tạo mã QR chuyển khoản VietQR có sẵn số tiền và nội dung"
lead: "Dành cho người bán hàng, chủ nhà trọ, thủ quỹ lớp hay bất kỳ ai cần nhận tiền nhanh: tạo mã QR để người chuyển chỉ việc quét, không phải gõ số tài khoản, số tiền và nội dung."
tools: [vietqr, qr-code-generator, number-to-words]
published: "2026-12-11"
updated: "2026-12-11"
faq:
  - q: "Mã VietQR tạo trên mạng có lấy được tiền của tôi không?"
    a: "Mã QR nhận tiền chỉ chứa thông tin để người khác chuyển vào tài khoản của bạn: mã ngân hàng, số tài khoản, số tiền và nội dung. Nó không chứa mật khẩu hay mã OTP nên không thể dùng để rút tiền từ tài khoản của bạn."
  - q: "Người chuyển có sửa được số tiền trong mã không?"
    a: "Với mã có sẵn số tiền, đa số ứng dụng ngân hàng điền sẵn số tiền khi quét. Một số ứng dụng vẫn cho sửa trước khi xác nhận, nên người bán vẫn cần kiểm tra số tiền thực nhận trong thông báo biến động số dư."
  - q: "Tạo mã cho ví MoMo, ZaloPay được không?"
    a: "Danh sách có một số ví như MoMo, ZaloPay, Viettel Money, VNPT Money. Hãy lấy đúng số tài khoản mà ví cấp để nhận chuyển khoản từ ngân hàng, rồi quét thử bằng ứng dụng ngân hàng để chắc chắn tên người nhận hiện đúng."
  - q: "Vì sao nội dung chuyển khoản bị mất dấu tiếng Việt?"
    a: "Công cụ tự bỏ dấu và ký tự đặc biệt, giới hạn 50 ký tự, vì nhiều ứng dụng ngân hàng không nhận chữ có dấu trong nội dung. Hãy viết nội dung ngắn gọn kiểu mã đơn hàng hoặc số phòng."
---

## Mã QR chuyển khoản dùng khi nào

Quầy bán hàng, phòng trọ thu tiền tháng, lớp học thu quỹ, người bán online gửi hoá đơn cho khách: đều cần người khác chuyển đúng tài khoản, đúng số tiền, ghi đúng nội dung. Gõ tay dễ sai một chữ số. Mã QR giải quyết việc đó: người chuyển mở ứng dụng ngân hàng, quét mã, kiểm tra rồi xác nhận.

Theo ghi chú trong mã nguồn của công cụ, chuỗi dữ liệu được tạo theo chuẩn VietQR của NAPAS (dựa trên chuẩn EMVCo), loại mã mà ứng dụng của các ngân hàng tham gia chuyển khoản nhanh 24/7 đều quét được.

## Có hai loại mã, chọn loại nào

| Loại mã | Khi nào dùng | Ví dụ |
| --- | --- | --- |
| QR tĩnh (không số tiền) | Số tiền mỗi lần khác nhau | Dán ở quầy, in trên danh thiếp, ảnh đại diện trang bán hàng |
| QR có sẵn số tiền | Một khoản cố định | Tiền phòng tháng 12, học phí, một đơn hàng cụ thể |

Cả hai loại đều không hết hạn, vì nội dung nằm ngay trong mã chứ không qua máy chủ nào. Muốn đổi số tiền hoặc nội dung, bạn tạo mã mới.

## Các bước tạo mã trên FastKit

Mở [Tạo mã QR chuyển khoản](/tao-ma-qr-chuyen-khoan) và điền lần lượt:

1. **Tìm ngân hàng**: gõ tên hoặc mã, không cần dấu, ví dụ "vietcom", "mb", "tech". Danh sách gồm các ngân hàng và một số ví điện tử tham gia chuyển khoản nhanh, tìm được cả theo tên cũ hoặc mã BIN 6 số. Chọn đúng ngân hàng ở ô **Ngân hàng / ví nhận tiền**.
2. Ở mục **Chuyển tới**, giữ **Số tài khoản** (thông dụng nhất) hoặc chọn **Số thẻ** nếu bạn muốn nhận bằng số thẻ ATM nội địa.
3. Nhập **Số tài khoản nhận**: chỉ gồm chữ số, từ 6 đến 19 số. Số thẻ cần 16–19 số. Dấu cách, dấu chấm, gạch ngang được bỏ qua.
4. **Tên chủ tài khoản (không bắt buộc)**: chỉ in kèm trên ảnh tải về để người chuyển đối chiếu, không nằm trong mã QR.
5. **Số tiền (không bắt buộc)**: gõ dạng 500000 hoặc 500.000 đều được. Ngay bên dưới, công cụ hiện số tiền bằng chữ để bạn soát lại số chữ số 0. Để trống nếu muốn người chuyển tự nhập.
6. **Nội dung chuyển khoản (không bắt buộc)**: tối đa 50 ký tự, không dấu. Công cụ cho bạn thấy nội dung thực tế sẽ nằm trong mã sau khi bỏ dấu.
7. Mã QR hiện ngay bên cạnh. Bấm **Tải ảnh PNG** để lưu ảnh có kèm tên ngân hàng, số tài khoản, tên chủ tài khoản, số tiền và nội dung.

Ô số tiền chỉ lấy các chữ số bạn gõ. Vì vậy đừng gõ "1,5 triệu": dấu phẩy bị bỏ và số tiền thành 15 đồng. Hãy gõ đầy đủ 1500000.

## Viết nội dung chuyển khoản sao cho dễ đối soát

Nội dung là thứ giúp bạn biết ai đã trả tiền gì khi xem sao kê. Vài cách đặt hiệu quả:

- Bán hàng online: mã đơn và số điện thoại, ví dụ `DH1205 0912345678`.
- Phòng trọ: số phòng và tháng, ví dụ `P203 T12 2026`.
- Thu quỹ lớp: họ tên viết liền không dấu và tên khoản thu, ví dụ `NGUYENVANAN QUY HK1`.

Tránh ký tự đặc biệt như `#`, `/`, `&`. Công cụ sẽ thay chúng bằng dấu cách, nên nội dung có thể khác ý bạn. Luôn đọc dòng nội dung sau khi làm sạch trước khi tải ảnh.

## Kiểm tra mã trước khi dùng

Đây là bước quan trọng nhất, nhất là khi bạn in mã dán lâu dài:

1. Dùng ứng dụng ngân hàng của chính bạn hoặc của người thân, quét mã trên màn hình.
2. Kiểm tra **tên người nhận** mà ứng dụng hiển thị. Mã QR không chứa tên; tên do ngân hàng tra cứu từ số tài khoản. Tên hiện đúng nghĩa là ngân hàng và số tài khoản đúng.
3. Kiểm tra số tiền và nội dung đã được điền sẵn đúng như bạn muốn.
4. Có thể thoát ra mà không chuyển, hoặc chuyển thử một khoản nhỏ.

Muốn xem chính xác dữ liệu nằm trong mã, mở mục **Chuỗi dữ liệu trong mã QR (để kiểm tra)**. Chuỗi gồm các trường nối tiếp: mã NAPAS, mã BIN ngân hàng, số tài khoản, số tiền, nội dung và mã kiểm tra lỗi ở cuối.

## Với người chuyển tiền: luôn nhìn tên trước khi xác nhận

Kẻ gian có thể dán đè mã QR của họ lên mã của cửa hàng, hoặc gửi ảnh QR kèm lời mời "nhận hoàn tiền", "nhận thưởng". Trước khi bấm xác nhận, hãy đọc tên người nhận trên ứng dụng và so với tên chủ cửa hàng hoặc người bạn định trả. Không khớp thì dừng lại.

Người bán nên kiểm tra mã dán ở quầy định kỳ, và in tên chủ tài khoản ngay trên ảnh để khách đối chiếu. Ảnh PNG tải từ công cụ đã có sẵn dòng tên này nếu bạn điền.

## In và dán mã ở quầy

Ảnh PNG có sẵn khung thông tin, in được trên giấy A5 hoặc A6 rồi ép plastic. Vài lưu ý để mã dễ quét:

- Không thu nhỏ quá mức; mã nên rộng ít nhất vài cm để quét từ khoảng cách cầm điện thoại.
- Giữ nguyên viền trắng quanh mã, không cắt sát.
- Tránh ép plastic bóng loáng dưới đèn mạnh, vì ánh phản chiếu làm camera khó đọc.

## Mã QR chuyển khoản khác gì mã QR thông thường

Công cụ [Tạo mã QR](/tao-ma-qr) dùng cho liên kết, văn bản, Wi-Fi, danh thiếp, email, SMS, số điện thoại. Nếu bạn gõ số tài khoản vào đó, ứng dụng ngân hàng chỉ thấy một dòng chữ, không hiểu đó là lệnh chuyển tiền. Với mục đích nhận tiền, luôn dùng công cụ VietQR. Ngược lại, muốn dán thêm mã dẫn tới trang bán hàng hay Wi-Fi cho khách, hãy dùng công cụ tạo mã QR thông thường.

Nhiều ứng dụng ngân hàng cũng có sẵn chức năng tạo mã QR nhận tiền. Cách đó tiện khi bạn chỉ có một tài khoản và đang dùng điện thoại. Công cụ trên web hữu ích khi bạn cần tạo nhiều mã có số tiền khác nhau, cần ảnh có khung thông tin để in, hoặc tạo mã cho tài khoản ở ngân hàng khác.

## Ghi số tiền bằng chữ cho phiếu thu

Nếu bạn còn lập phiếu thu, hoá đơn tay hoặc hợp đồng kèm mã QR, dùng [Đọc số thành chữ](/doc-so-thanh-chu) để viết số tiền bằng chữ đúng cách đọc: ví dụ 1.250.000 thành "Một triệu hai trăm năm mươi nghìn đồng". Muốn kiểm tra thu nhập trước khi ghi số tiền lương vào hợp đồng, xem [cách tính lương Gross Net](/huong-dan/cach-tinh-luong-gross-net).

## Về dữ liệu của bạn

Mã QR được tạo ngay trên trình duyệt, số tài khoản và số tiền không gửi lên máy chủ và không được lưu lại sau khi đóng trang.
