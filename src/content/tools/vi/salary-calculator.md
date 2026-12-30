---
title: "Tính lương Gross sang Net 2026, thuế TNCN | FastKit"
description: "Quy đổi lương Gross ↔ Net theo quy định mới: giảm trừ 15,5 triệu, biểu thuế 5 bậc, BHXH, BHYT, BHTN, lương tối thiểu vùng 2026. Có chi tiết từng bậc thuế."
h1: "Tính lương Gross ↔ Net"
lead: "Nhập lương Gross để biết thực nhận, hoặc nhập mức Net mong muốn để tính ngược Gross. Bảng kết quả tách rõ bảo hiểm, giảm trừ gia cảnh, thuế từng bậc và chi phí doanh nghiệp."
faq:
  - q: "Từ năm 2026 cách tính thuế TNCN thay đổi gì?"
    a: "Từ kỳ tính thuế 2026, giảm trừ bản thân tăng lên 15,5 triệu đồng/tháng, người phụ thuộc 6,2 triệu đồng/tháng (Nghị quyết 110/2025/UBTVQH15), và biểu thuế lương rút từ 7 bậc xuống 5 bậc (Luật Thuế TNCN số 109/2025/QH15)."
  - q: "Lương đóng bảo hiểm khác lương thực tế thì nhập thế nào?"
    a: "Chọn “Mức khác” ở mục Lương đóng bảo hiểm và nhập mức ghi trong hợp đồng. Công cụ cảnh báo nếu mức này thấp hơn lương tối thiểu vùng."
  - q: "Vì sao lương cao thì bảo hiểm không tăng nữa?"
    a: "BHXH và BHYT chỉ tính trên tối đa 20 lần lương cơ sở (50,6 triệu đồng từ 01/07/2026), BHTN tối đa 20 lần lương tối thiểu vùng (vùng I là 106,2 triệu đồng)."
  - q: "Tính Net sang Gross có chính xác không?"
    a: "Công cụ giải ngược đúng công thức Gross → Net nên kết quả khớp tới từng đồng (chênh lệch tối đa 1 đồng do làm tròn)."
---

## Cách dùng

1. Chọn **Gross → Net** hoặc **Net → Gross**, nhập số tiền mỗi tháng.
2. Chọn kỳ áp dụng (mặc định là bộ tham số đang có hiệu lực hôm nay), số người phụ thuộc và vùng nơi làm việc.
3. Chọn lương đóng bảo hiểm bằng lương Gross hoặc nhập mức khác.
4. Xem bảng chi tiết, thuế từng bậc và chi phí doanh nghiệp. Mức lương của bạn được tính ngay trên trình duyệt, không gửi đi đâu.

## Công thức tính

- **Bảo hiểm người lao động đóng** = 8% BHXH + 1,5% BHYT (tính trên lương đóng bảo hiểm, tối đa 20 lần lương cơ sở) + 1% BHTN (tối đa 20 lần lương tối thiểu vùng).
- **Thu nhập tính thuế** = Gross − bảo hiểm − giảm trừ bản thân − số người phụ thuộc × giảm trừ người phụ thuộc.
- **Thuế TNCN** tính luỹ tiến từng phần; **Net** = Gross − bảo hiểm − thuế.
- **Doanh nghiệp đóng thêm** 21,5%: BHXH 17%, bảo hiểm tai nạn lao động – bệnh nghề nghiệp 0,5%, BHYT 3%, BHTN 1%.

Ví dụ với bộ tham số từ 01/07/2026: Gross 30.000.000 đ, không người phụ thuộc, vùng I → bảo hiểm 3.150.000 đ, thu nhập tính thuế 11.350.000 đ, thuế 635.000 đ, **Net 26.215.000 đ**.

## Biểu thuế luỹ tiến từng phần (thu nhập tính thuế mỗi tháng)

| Bậc | Từ kỳ tính thuế 2026 | Thuế suất | Đến hết năm 2025 | Thuế suất |
|---|---|---|---|---|
| 1 | Đến 10 triệu | 5% | Đến 5 triệu | 5% |
| 2 | Trên 10 đến 30 triệu | 10% | Trên 5 đến 10 triệu | 10% |
| 3 | Trên 30 đến 60 triệu | 20% | Trên 10 đến 18 triệu | 15% |
| 4 | Trên 60 đến 100 triệu | 30% | Trên 18 đến 32 triệu | 20% |
| 5 | Trên 100 triệu | 35% | Trên 32 đến 52 triệu | 25% |
| 6 | — | — | Trên 52 đến 80 triệu | 30% |
| 7 | — | — | Trên 80 triệu | 35% |

## Bộ tham số và văn bản pháp luật

| Áp dụng | Giảm trừ bản thân / người phụ thuộc | Lương cơ sở | Lương tối thiểu vùng I–IV |
|---|---|---|---|
| 01/07/2024 – 31/12/2025 | 11 tr / 4,4 tr (NQ 954/2020/UBTVQH14) | 2.340.000 đ (NĐ 73/2024/NĐ-CP) | 4,96 / 4,41 / 3,86 / 3,45 tr (NĐ 74/2024/NĐ-CP) |
| 01/01/2026 – 30/06/2026 | 15,5 tr / 6,2 tr (NQ 110/2025/UBTVQH15) | 2.340.000 đ | 5,31 / 4,73 / 4,14 / 3,70 tr (NĐ 293/2025/NĐ-CP) |
| Từ 01/07/2026 | 15,5 tr / 6,2 tr | 2.530.000 đ (NĐ 161/2026/NĐ-CP) | 5,31 / 4,73 / 4,14 / 3,70 tr |

Tỷ lệ bảo hiểm theo Luật BHXH 2024 (41/2024/QH15), Luật Việc làm 2025 (74/2025/QH15), Luật BHYT và Nghị định 58/2020/NĐ-CP. Công cụ hiển thị ngày hiệu lực và danh sách văn bản nguồn ngay dưới kết quả.

**Thông tin cần được kiểm chứng lại trước khi áp dụng chính thức.** Công cụ giả định người lao động cư trú, ký hợp đồng từ 3 tháng trở lên, toàn bộ thu nhập chịu thuế và chưa tính đoàn phí công đoàn. Cần ghi số tiền bằng chữ trên hợp đồng? Dùng [Đọc số thành chữ](/doc-so-thanh-chu).
