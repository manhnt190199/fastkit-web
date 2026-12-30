---
title: "Tính lợi nhuận, biên lãi, markup, hoà vốn | FastKit"
description: "Tính lợi nhuận, biên lợi nhuận (margin) và tỷ lệ markup từ giá vốn, giá bán; đặt giá theo biên mong muốn; tính số sản phẩm cần bán để hoà vốn."
h1: "Tính lợi nhuận và biên lợi nhuận"
lead: "Công cụ cho người bán hàng: biết mỗi sản phẩm lãi bao nhiêu, nên đặt giá bán bao nhiêu để đạt biên lãi mong muốn và cần bán bao nhiêu để hoà vốn."
faq:
  - q: "Margin và markup khác nhau thế nào?"
    a: "Cùng khoản lãi nhưng chia cho hai mốc khác nhau. Giá vốn 80.000 đ, giá bán 100.000 đ, lãi 20.000 đ: margin = 20.000 ÷ 100.000 = 20%, markup = 20.000 ÷ 80.000 = 25%."
  - q: "Muốn lãi 30% thì cộng 30% vào giá vốn có đúng không?"
    a: "Nếu 30% là markup thì đúng. Nếu muốn biên lợi nhuận 30% trên giá bán thì giá bán = giá vốn ÷ 0,7, tức cộng khoảng 42,86% vào giá vốn."
  - q: "Điểm hoà vốn tính thế nào?"
    a: "Số sản phẩm hoà vốn = chi phí cố định ÷ (giá bán − biến phí mỗi sản phẩm), làm tròn lên. Ví dụ chi phí cố định 10 triệu, giá 50.000 đ, biến phí 30.000 đ → cần bán 500 sản phẩm."
  - q: "Kết quả đã trừ thuế chưa?"
    a: "Chưa. Công cụ tính trên số liệu bạn nhập, không tự trừ thuế, phí sàn hay chi phí khác. Hãy cộng các khoản đó vào giá vốn hoặc biến phí nếu cần."
---

## Cách dùng

1. **Lợi nhuận từ giá vốn & giá bán**: nhập giá vốn, giá bán (và số lượng nếu muốn biết tổng lãi).
2. **Tính giá bán**: nhập giá vốn và biên lợi nhuận hoặc markup mong muốn.
3. **Điểm hoà vốn**: nhập chi phí cố định trong kỳ, giá bán và biến phí mỗi sản phẩm.

## Công thức

- **Lợi nhuận** = giá bán − giá vốn.
- **Biên lợi nhuận (margin)** = lợi nhuận ÷ giá bán × 100%.
- **Markup** = lợi nhuận ÷ giá vốn × 100%.
- **Giá bán theo margin m** = giá vốn ÷ (1 − m); **theo markup k** = giá vốn × (1 + k).
- Đổi qua lại: markup = m ÷ (1 − m); margin = k ÷ (1 + k).
- **Sản lượng hoà vốn** = chi phí cố định ÷ (giá bán − biến phí), làm tròn lên; doanh thu hoà vốn = sản lượng × giá bán.

## Lưu ý

- Chi phí cố định không đổi theo số lượng bán (mặt bằng, lương cố định…); biến phí tăng theo từng sản phẩm (nguyên liệu, bao bì, phí vận chuyển…).
- Kết quả chỉ mang tính tham khảo, chưa gồm thuế và các chi phí phát sinh.
- Xem thêm: [Tính thuế VAT](/tinh-thue-vat), [Tính giảm giá](/tinh-giam-gia).
