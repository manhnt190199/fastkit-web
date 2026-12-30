---
title: "Tính giảm giá, giá sau khuyến mãi | FastKit"
description: "Tính giá sau giảm theo % hoặc số tiền, giảm chồng nhiều lần (giảm 20% rồi thêm 10%), số tiền tiết kiệm; tìm ngược % giảm từ giá gốc và giá bán."
h1: "Tính giảm giá"
lead: "Biết ngay giá phải trả khi cửa hàng giảm %, giảm tiền mặt hay áp nhiều mã giảm giá liên tiếp, và mức giảm thật sự là bao nhiêu phần trăm."
faq:
  - q: "Giảm 20% rồi giảm thêm 10% có bằng giảm 30% không?"
    a: "Không. Lần giảm thứ hai tính trên giá đã giảm: 1.000.000 đ giảm 20% còn 800.000 đ, giảm thêm 10% còn 720.000 đ — tương đương giảm 28% một lần."
  - q: "Thứ tự giảm % và giảm tiền có quan trọng không?"
    a: "Có. Giảm 10% rồi trừ 50.000 đ khác với trừ 50.000 đ rồi mới giảm 10%. Công cụ áp dụng đúng theo thứ tự bạn nhập, giống cách nhiều sàn thương mại điện tử áp mã."
  - q: "Làm sao biết cửa hàng giảm thật bao nhiêu %?"
    a: "Chọn chế độ “Tìm % giảm từ hai giá”, nhập giá gốc niêm yết và giá bán. Ví dụ 250.000 đ còn 199.000 đ là giảm 20,4%."
  - q: "Giảm theo số tiền lớn hơn giá thì sao?"
    a: "Giá sau giảm không xuống dưới 0 — phần giảm vượt quá giá được bỏ qua."
---

## Cách dùng

1. Chế độ **Tính giá sau giảm**: nhập giá gốc, rồi nhập từng lần giảm theo % hoặc theo số tiền. Bấm **Thêm lần giảm** nếu có nhiều ưu đãi chồng nhau.
2. Xem giá phải trả, số tiền tiết kiệm và mức giảm tương đương một lần.
3. Chế độ **Tìm % giảm từ hai giá**: nhập giá gốc và giá bán để biết mức giảm thực tế.

## Công thức tính

- Giảm theo %: **giá sau giảm = giá × (1 − % giảm ÷ 100)**.
- Giảm theo số tiền: **giá sau giảm = giá − số tiền giảm** (không nhỏ hơn 0).
- Giảm chồng: áp lần lượt từng công thức trên giá đã giảm. Hai lần giảm a% và b% tương đương giảm **1 − (1 − a)(1 − b)**, ví dụ 20% và 10% → 28%.
- Tìm % giảm: **(giá gốc − giá bán) ÷ giá gốc × 100**.

## Lưu ý

- Số tiền giữ tới 2 chữ số thập phân ở mỗi bước; cửa hàng có thể làm tròn khác đôi chút.
- Kết quả chỉ để tham khảo, điều kiện khuyến mãi thực tế do người bán quy định.
- Tính VAT sau khi giảm giá: [Tính thuế VAT](/tinh-thue-vat). Các phép tính phần trăm khác: [Tính phần trăm](/tinh-phan-tram).
