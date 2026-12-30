---
title: "Tính lãi tiết kiệm ngân hàng theo ngày | FastKit"
description: "Tính tiền lãi gửi tiết kiệm có kỳ hạn theo số ngày thực tế, tái tục gốc + lãi nhiều kỳ (lãi kép) hoặc rút lãi, và gửi góp hằng tháng."
h1: "Tính lãi tiết kiệm ngân hàng"
lead: "Nhập số tiền gửi, lãi suất và kỳ hạn để biết tiền lãi, ngày đáo hạn và số tiền nhận về. Có tái tục nhiều kỳ, chọn nhập lãi vào gốc hoặc rút lãi, và chế độ gửi góp mỗi tháng."
faq:
  - q: "Ngân hàng tính lãi tiết kiệm theo công thức nào?"
    a: "Phổ biến nhất là: tiền lãi = số tiền gửi × lãi suất năm × số ngày thực gửi ÷ 365. Kỳ hạn 6 tháng gửi từ 01/01/2025 đến 01/07/2025 có 181 ngày, nên 100 triệu đồng với lãi 6%/năm được 2.975.342 đồng."
  - q: "Tái tục gốc + lãi có lợi hơn rút lãi không?"
    a: "Với cùng lãi suất, tái tục cả gốc và lãi cho tiền lãi nhiều hơn vì kỳ sau tính lãi trên số tiền lớn hơn (lãi kép). Thực tế lãi suất kỳ sau là lãi suất ngân hàng niêm yết tại ngày tái tục, có thể khác lãi suất bạn nhập."
  - q: "Gửi góp hằng tháng được tính lãi thế nào?"
    a: "Công cụ coi mỗi lần góp là một khoản tiền gửi riêng, hưởng lãi đơn từ ngày góp tới ngày đáo hạn chung. Các sản phẩm tiết kiệm tích luỹ của từng ngân hàng có thể có quy định khác."
  - q: "Rút trước hạn thì sao?"
    a: "Phần lớn ngân hàng chỉ trả lãi suất không kỳ hạn rất thấp cho tiền rút trước hạn. Công cụ không tính trường hợp này."
---

## Cách dùng

1. Chọn **Gửi có kỳ hạn** hoặc **Gửi góp hằng tháng**.
2. Nhập số tiền, lãi suất năm, kỳ hạn (1, 3, 6, 12 tháng… hoặc tự nhập) và ngày gửi.
3. Muốn gửi nhiều kỳ liên tiếp, tăng **số kỳ gửi** rồi chọn tái tục cả gốc và lãi hoặc chỉ tái tục gốc.
4. Xem tiền lãi từng kỳ, ngày đáo hạn và tổng tiền nhận về.

## Công thức tính lãi tiết kiệm

**Tiền lãi = Số tiền gửi × Lãi suất năm × Số ngày thực gửi ÷ 365**, làm tròn tới đồng.

- Số ngày tính theo lịch thực tế: kỳ 12 tháng từ 01/01/2024 có 366 ngày vì năm 2024 nhuận.
- Kỳ hạn tháng cộng theo lịch: gửi 31/01 kỳ 1 tháng sẽ đáo hạn 28/02 (hoặc 29/02 năm nhuận).
- **Tái tục gốc + lãi**: kỳ sau tính lãi trên gốc cộng lãi kỳ trước. Ví dụ 100 triệu, 6%/năm, kỳ 6 tháng từ 01/01/2025: kỳ 1 được 2.975.342 đ, kỳ 2 (184 ngày) được 3.114.651 đ.
- **Gửi góp**: lãi mỗi lần góp = số tiền góp × lãi suất × số ngày từ ngày góp tới đáo hạn ÷ 365.

## Lưu ý

- Kết quả là **ước tính** tham khảo. Lãi suất, cách đếm ngày và điều khoản tái tục tuỳ từng ngân hàng; hãy đối chiếu biểu lãi suất tại thời điểm gửi.
- Muốn so sánh với chi phí đi vay, dùng [Tính lãi vay](/tinh-lai-vay); tính nhanh tỷ lệ tăng trưởng với [Tính phần trăm](/tinh-phan-tram).
