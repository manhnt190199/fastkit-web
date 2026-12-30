---
title: "Tính tiền điện sinh hoạt bậc thang EVN | FastKit"
description: "Tính tiền điện theo 6 bậc giá EVN (Quyết định 1279/QĐ-BCT từ 10/05/2025), có thuế GTGT 8% hoặc 10%, nhiều hộ dùng chung, tính ngược số kWh."
h1: "Tính tiền điện sinh hoạt theo giá bậc thang"
lead: "Nhập số kWh dùng trong tháng để biết tiền điện từng bậc, thuế GTGT và tổng phải trả; hoặc nhập số tiền trên hoá đơn để ước tính số điện. Đơn giá chỉnh sửa được khi biểu giá thay đổi."
faq:
  - q: "Giá điện sinh hoạt hiện nay là bao nhiêu?"
    a: "Công cụ dùng giá theo Quyết định 1279/QĐ-BCT, hiệu lực từ 10/05/2025 (chưa gồm thuế GTGT): bậc 1 1.984 đ, bậc 2 2.050 đ, bậc 3 2.380 đ, bậc 4 2.998 đ, bậc 5 3.350 đ, bậc 6 3.460 đ/kWh. Giá có thể được điều chỉnh, hãy kiểm tra biểu giá hiện hành của EVN."
  - q: "Vì sao thuế GTGT mặc định là 8%?"
    a: "Tiền điện đang thuộc diện được giảm thuế GTGT từ 10% xuống 8% theo chính sách của Nhà nước. Khi chính sách hết hiệu lực, chọn 10%. Mức thuế áp dụng được ghi trên hoá đơn tiền điện."
  - q: "Nhiều hộ dùng chung một công tơ tính thế nào?"
    a: "Định mức của mỗi bậc được nhân với số hộ. Ví dụ 2 hộ: bậc 1 là 0–100 kWh, bậc 2 là 101–200 kWh, bậc 3 là 201–400 kWh… Cần đăng ký số hộ với điện lực để được áp dụng."
  - q: "Vì sao tiền điện tháng này khác kết quả?"
    a: "Nếu kỳ ghi chỉ số không tròn một tháng hoặc giá điện thay đổi giữa kỳ, điện lực chia định mức và tính giá theo số ngày. Ngoài ra hoá đơn có thể làm tròn khác."
---

## Cách dùng

1. Chọn **Số kWh → tiền điện**, nhập số điện tiêu thụ (chỉ số mới trừ chỉ số cũ trên công tơ).
2. Nhập số hộ dùng chung công tơ (mặc định 1) và chọn thuế GTGT 8% hoặc 10%.
3. Xem tiền từng bậc, tiền trước thuế, thuế GTGT và tổng phải trả.
4. Chế độ **Tiền điện → số kWh** giúp ước tính số điện đã dùng từ số tiền trên hoá đơn.

## Cách tính tiền điện bậc thang

Giá theo **Quyết định 1279/QĐ-BCT, hiệu lực 10/05/2025** (đồng/kWh, chưa gồm thuế):

| Bậc | Định mức (1 hộ) | Đơn giá |
|---|---|---|
| 1 | 0–50 kWh | 1.984 |
| 2 | 51–100 kWh | 2.050 |
| 3 | 101–200 kWh | 2.380 |
| 4 | 201–300 kWh | 2.998 |
| 5 | 301–400 kWh | 3.350 |
| 6 | Từ 401 kWh | 3.460 |

**Tiền điện = Σ (số kWh ở mỗi bậc × đơn giá bậc)**, sau đó cộng thuế GTGT. Ví dụ 300 kWh: 50 × 1.984 + 50 × 2.050 + 100 × 2.380 + 100 × 2.998 = 739.500 đ; thêm 8% thuế là 798.660 đ.

## Lưu ý

- Hãy **kiểm tra biểu giá hiện hành** của EVN; nếu giá đã đổi, mở mục "Đơn giá từng bậc" để sửa, bấm khôi phục để quay về giá mặc định.
- Kết quả là ước tính tham khảo, chưa tính giá điện kinh doanh, hộ nghèo, hộ chính sách hay kỳ ghi chỉ số lệch ngày.
- Chia tiền điện phòng trọ cho nhiều người? Dùng [Chia tiền nhóm](/chia-tien-nhom). Tách thuế GTGT của số tiền bất kỳ với [Tính thuế VAT](/tinh-thue-vat).
