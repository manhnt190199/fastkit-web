---
title: "Cách tính tiền điện sinh hoạt bậc thang | FastKit"
description: "Cách tính tiền điện sinh hoạt theo 6 bậc giá EVN (Quyết định 1279/QĐ-BCT từ 10/05/2025), cộng thuế GTGT. Ví dụ 250 kWh, nhiều hộ chung công tơ."
h1: "Cách tính tiền điện sinh hoạt theo giá bậc thang"
lead: "Dành cho chủ nhà trọ, người ở ghép hay gia đình thấy hoá đơn tháng này tăng vọt: hiểu giá điện bậc thang vận hành ra sao, tự tính được tiền điện từ số kWh và kiểm tra lại số tiền trên hoá đơn."
tools: [electricity-bill, split-bill, vat-calculator]
published: "2026-12-25"
updated: "2026-12-25"
faq:
  - q: "Dùng 250 kWh một tháng thì tiền điện bao nhiêu?"
    a: "Theo giá của Quyết định 1279/QĐ-BCT, 1 hộ dùng 250 kWh trả 589.600 đ chưa thuế. Cộng thuế GTGT 8% là 636.768 đ; nếu thuế 10% là 648.560 đ."
  - q: "Giá điện bậc thang hiện nay có mấy bậc?"
    a: "Điện sinh hoạt có 6 bậc: 0–50, 51–100, 101–200, 201–300, 301–400 kWh và từ 401 kWh. Giá mặc định trong công cụ (chưa thuế) từ 1.984 đ đến 3.460 đ/kWh."
  - q: "Vì sao dùng gấp đôi số điện mà tiền điện tăng hơn gấp đôi?"
    a: "Vì phần kWh dùng thêm rơi vào bậc giá cao hơn. Ví dụ 1 hộ dùng 100 kWh trả 217.836 đ (gồm thuế 8%), còn 200 kWh trả 474.876 đ, tức gấp hơn 2,1 lần."
  - q: "Phòng trọ nhiều người dùng chung công tơ có được tính rẻ hơn không?"
    a: "Nếu đăng ký với điện lực số hộ dùng chung, định mức mỗi bậc được nhân với số hộ. Ví dụ 2 hộ dùng 250 kWh chỉ trả 564.192 đ (thuế 8%), thay vì 636.768 đ khi tính như 1 hộ."
  - q: "Thuế GTGT tiền điện là 8% hay 10%?"
    a: "Công cụ để mặc định 8% do chính sách giảm thuế GTGT đang áp dụng cho tiền điện; khi chính sách hết hiệu lực, thuế suất trở lại 10%. Mức thuế thực tế được ghi trên hoá đơn của bạn."
---

## Giá điện bậc thang là gì

Điện sinh hoạt không tính một giá cho mọi kWh. Số điện bạn dùng trong tháng được chia thành từng **bậc**: 50 kWh đầu tính giá thấp nhất, phần tiếp theo tính giá cao hơn, cứ thế lên tới bậc 6. Dùng càng nhiều, phần dùng thêm càng đắt.

Điều này giải thích cảm giác quen thuộc mỗi mùa nóng: số điện tăng chưa tới gấp đôi mà hoá đơn đã gần gấp đôi.

**Cách nhanh nhất:** mở [Tính tiền điện](/tinh-tien-dien), nhập số kWh, công cụ chia bậc, cộng thuế và cho tổng tiền ngay.

## Biểu giá công cụ đang dùng

Đơn giá mặc định trong công cụ theo **Quyết định 1279/QĐ-BCT, hiệu lực từ 10/05/2025**, tính bằng đồng/kWh, chưa gồm thuế GTGT:

| Bậc | Định mức cho 1 hộ | Đơn giá |
|---|---|---|
| 1 | 0–50 kWh | 1.984 đ |
| 2 | 51–100 kWh | 2.050 đ |
| 3 | 101–200 kWh | 2.380 đ |
| 4 | 201–300 kWh | 2.998 đ |
| 5 | 301–400 kWh | 3.350 đ |
| 6 | Từ 401 kWh | 3.460 đ |

Giá điện có thể được điều chỉnh. Trước khi dựa vào kết quả, hãy kiểm tra biểu giá hiện hành của EVN; nếu giá đã đổi, bạn sửa được đơn giá từng bậc ngay trong công cụ.

## Công thức tính

**Tiền điện chưa thuế = tổng (số kWh trong mỗi bậc × đơn giá bậc đó)**

**Tổng phải trả = tiền điện chưa thuế + thuế GTGT**

Công cụ làm tròn tiền từng bậc tới đồng, rồi tính thuế GTGT trên tổng và làm tròn tới đồng.

### Ví dụ: 1 hộ dùng 250 kWh

| Bậc | Số kWh | Đơn giá | Thành tiền |
|---|---|---|---|
| 1 | 50 | 1.984 | 99.200 |
| 2 | 50 | 2.050 | 102.500 |
| 3 | 100 | 2.380 | 238.000 |
| 4 | 50 | 2.998 | 149.900 |
| **Cộng** | **250** | | **589.600** |

- Thuế GTGT 8%: 589.600 × 8% = **47.168 đ**. Tổng phải trả **636.768 đ**, bình quân khoảng 2.547 đ/kWh đã gồm thuế.
- Nếu thuế 10%: thuế 58.960 đ, tổng **648.560 đ**.

Lưu ý 50 kWh cuối cùng (từ 201 đến 250) đã rơi vào bậc 4 với giá 2.998 đ, cao hơn bậc 1 hơn 1.000 đ mỗi kWh.

### Tiền điện tăng thế nào khi dùng nhiều hơn

Cùng 1 hộ, thuế 8%, giá mặc định:

| Số điện trong tháng | Tổng phải trả |
|---|---|
| 50 kWh | 107.136 đ |
| 100 kWh | 217.836 đ |
| 200 kWh | 474.876 đ |
| 250 kWh | 636.768 đ |
| 300 kWh | 798.660 đ |
| 450 kWh | 1.347.300 đ |

Từ 100 lên 200 kWh, số điện gấp đôi nhưng tiền điện gấp hơn 2,1 lần. Từ 300 lên 450 kWh, 50 kWh cuối đã tính giá bậc 6.

## Nhiều hộ dùng chung một công tơ

Khi nhiều hộ dùng chung công tơ và đã **đăng ký số hộ với điện lực**, định mức mỗi bậc được nhân với số hộ. Với 2 hộ: bậc 1 là 0–100 kWh, bậc 2 là 101–200 kWh, bậc 3 là 201–400 kWh, và cứ thế.

Ví dụ 2 hộ dùng chung 250 kWh: 100 kWh × 1.984 + 100 kWh × 2.050 + 50 kWh × 2.380 = **522.400 đ** chưa thuế, cộng 8% thuế là **564.192 đ**. So với 636.768 đ khi tính như 1 hộ, phần chênh hơn 72.000 đ mỗi tháng. Ô **Số hộ dùng chung công tơ** nhận từ 1 đến 50 hộ.

Sau khi có tổng tiền, muốn chia cho từng phòng hay từng người, dùng [Chia tiền nhóm](/chia-tien-nhom).

## Cách dùng công cụ từng bước

1. Mở [Tính tiền điện](/tinh-tien-dien). Ở **Chiều tính**, chọn **Số kWh → tiền điện**.
2. Nhập **Điện năng tiêu thụ trong tháng**: chỉ số mới trừ chỉ số cũ trên công tơ.
3. Nhập **Số hộ dùng chung công tơ** (mặc định 1).
4. Chọn **Thuế GTGT** 8% hoặc 10%, theo mức ghi trên hoá đơn của bạn.
5. Đọc **Tổng tiền phải trả**, **Giá bình quân (gồm thuế)** và bảng **Chi tiết theo bậc**, cùng các dòng tiền điện chưa thuế và thuế GTGT.
6. Nếu biểu giá đã thay đổi, mở **Đơn giá từng bậc (đồng/kWh, chưa gồm thuế)** để sửa; công cụ hiện cảnh báo bạn đang dùng đơn giá tự nhập. Bấm **Khôi phục giá mặc định** để quay về giá theo Quyết định 1279/QĐ-BCT.

### Tính ngược từ số tiền trên hoá đơn

Chọn **Tiền điện → số kWh** rồi nhập **Số tiền trên hoá đơn (đã gồm thuế GTGT)**. Ví dụ hoá đơn 500.000 đ, 1 hộ, thuế 8%: công cụ ước tính khoảng 207,8 kWh, và cho biết hoá đơn với 208 kWh là 500.779 đ. Cách này hữu ích khi bạn chỉ còn giữ số tiền mà không nhớ chỉ số công tơ.

## Vì sao hoá đơn thật có thể khác

- **Kỳ ghi chỉ số không tròn một tháng**: điện lực chia định mức theo số ngày thực tế của kỳ, nên ranh giới các bậc không còn đúng 50, 100, 200 kWh.
- **Giá điện thay đổi giữa kỳ**: phần điện trước và sau ngày điều chỉnh được tính theo giá khác nhau.
- **Thuế suất khác**: công cụ để mặc định 8% vì chính sách giảm thuế GTGT đang áp dụng cho tiền điện; khi chính sách hết hiệu lực thì thuế suất trở lại 10%.
- **Đối tượng khác**: công cụ chưa tính giá điện kinh doanh, điện trả trước, hộ nghèo hay hộ chính sách.
- **Làm tròn**: cách làm tròn trên hoá đơn có thể lệch vài đồng.

Kết quả là ước tính tham khảo; số tiền chính xác theo hoá đơn của điện lực.

## Lỗi thường gặp khi tự tính

- **Nhân cả số điện với giá bậc cao nhất**: chỉ phần vượt ngưỡng mới chịu giá bậc cao; 250 kWh không phải 250 × 2.998.
- **Quên thuế GTGT**: tiền chưa thuế 589.600 đ khác tổng phải trả 636.768 đ.
- **Chia tiền điện phòng trọ theo đầu người với giá 1 hộ** trong khi công tơ đã đăng ký nhiều hộ, hoặc ngược lại.
- **Dùng giá cũ**: kiểm tra biểu giá hiện hành trước khi so với hoá đơn.

## Xem thêm

Cần tách phần thuế GTGT của một khoản tiền bất kỳ, dùng [Tính thuế VAT](/tinh-thue-vat). Nếu đang lập ngân sách chi tiêu gia đình theo thu nhập thực nhận, đọc thêm [cách tính lương Gross sang Net](/huong-dan/cach-tinh-luong-gross-net). Mọi phép tính chạy trên trình duyệt; số liệu bạn nhập không được gửi lên máy chủ.
