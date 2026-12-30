---
title: "Cách tính VAT ngược, tìm giá trước thuế | FastKit"
description: "Công thức tính thuế VAT ngược: lấy tổng tiền chia (1 + thuế suất) ra giá trước thuế. Ví dụ VAT 8%, 10%, 5%, cách làm tròn và lỗi hay gặp."
h1: "Cách tính VAT ngược: tách giá trước thuế từ tổng tiền"
lead: "Dành cho kế toán, người bán hàng và ai đang cầm một hoá đơn đã gồm thuế giá trị gia tăng mà cần biết giá trước thuế. Bài viết đưa công thức đúng, ví dụ với VAT 8% và 10%, cách làm tròn tới đồng và lỗi tính sai phổ biến nhất."
tools: [vat-calculator, percentage-calculator, quote-generator, number-to-words]
published: "2026-12-25"
updated: "2026-12-25"
faq:
  - q: "Công thức tính thuế VAT ngược là gì?"
    a: "Giá trước thuế = tổng tiền đã gồm VAT ÷ (1 + thuế suất). Tiền thuế = tổng tiền − giá trước thuế. Ví dụ tổng 1.080.000 đ, thuế 8%: 1.080.000 ÷ 1,08 = 1.000.000 đ, tiền thuế 80.000 đ."
  - q: "Tại sao không lấy tổng tiền nhân 8% để ra tiền thuế?"
    a: "Vì tổng tiền đã chứa sẵn phần thuế, nhân 8% là tính thuế trên cả thuế. Với tổng 1.500.000 đ, cách sai cho tiền thuế 120.000 đ, trong khi đúng là 111.111 đ."
  - q: "Nên dùng VAT 8% hay 10%?"
    a: "Mức 8% là thuế suất 10% được giảm 2% theo chính sách giảm thuế GTGT của Nhà nước trong từng giai đoạn và không áp dụng cho mọi hàng hoá, dịch vụ. Hãy kiểm tra văn bản đang có hiệu lực cho mặt hàng của bạn hoặc hỏi kế toán."
  - q: "Tính VAT ngược 10% của 10 triệu thì giá trước thuế bao nhiêu?"
    a: "10.000.000 ÷ 1,1 = 9.090.909 đ (làm tròn tới đồng), tiền thuế 909.091 đ. Nếu thuế suất 8% thì giá trước thuế là 9.259.259 đ và tiền thuế 740.741 đ."
  - q: "Tiền thuế lẻ đồng được làm tròn thế nào?"
    a: "Công cụ làm tròn giá trước thuế tới đồng, từ 0,5 trở lên làm tròn lên, rồi lấy tổng trừ giá trước thuế để ra tiền thuế. Nhờ vậy hai số luôn cộng lại đúng bằng tổng tiền."
---

## Tính VAT ngược là gì

Thông thường ta tính **xuôi**: có giá chưa thuế, nhân thuế suất ra tiền thuế, cộng lại thành tổng thanh toán. **Tính VAT ngược** là chiều ngược lại: bạn chỉ có tổng tiền đã gồm thuế giá trị gia tăng (thuế GTGT, VAT), cần tách ra giá trước thuế và tiền thuế.

Các tình huống hay gặp:

- Khách chốt giá "trọn gói 1,5 triệu đã gồm VAT", bạn cần ghi giá chưa thuế và tiền thuế lên hoá đơn.
- Nhà cung cấp báo giá đã gồm thuế, bạn muốn so với một nơi báo giá chưa thuế.
- Bạn nhận hoá đơn tiền ăn, tiền khách sạn và cần tách phần thuế để hạch toán.

## Công thức tính thuế VAT ngược

**Giá trước thuế = Tổng tiền đã gồm VAT ÷ (1 + thuế suất)**

**Tiền thuế VAT = Tổng tiền − Giá trước thuế**

Thuế suất viết dưới dạng thập phân: 10% là 0,1, nên chia cho 1,1; 8% chia cho 1,08; 5% chia cho 1,05.

Công thức này suy ra từ chiều xuôi. Vì tổng tiền = giá trước thuế × (1 + thuế suất), muốn tìm giá trước thuế thì chỉ việc chia ngược lại.

## Ví dụ tính VAT ngược từng bước

**Ví dụ 1: tổng 1.080.000 đ, VAT 8%**

1. Giá trước thuế: 1.080.000 ÷ 1,08 = **1.000.000 đ**.
2. Tiền thuế: 1.080.000 − 1.000.000 = **80.000 đ**.

**Ví dụ 2: tổng 2.750.000 đ, VAT 10%**

1. Giá trước thuế: 2.750.000 ÷ 1,1 = **2.500.000 đ**.
2. Tiền thuế: 2.750.000 − 2.500.000 = **250.000 đ**.

**Ví dụ 3: tổng 1.500.000 đ, VAT 8%, kết quả lẻ**

1. 1.500.000 ÷ 1,08 = 1.388.888,89. Làm tròn tới đồng được **1.388.889 đ**.
2. Tiền thuế: 1.500.000 − 1.388.889 = **111.111 đ**.
3. Kiểm tra xuôi: 1.388.889 × 8% = 111.111,12, làm tròn 111.111 đ. Cộng lại đúng 1.500.000 đ.

**Ví dụ 4: hoá đơn nhỏ 99.000 đ, VAT 8%**

Giá trước thuế 91.667 đ, tiền thuế 7.333 đ.

## Cùng một tổng tiền, mỗi thuế suất cho kết quả khác nhau

Bảng dưới tách tổng 1.500.000 đ theo các mức thuế suất có sẵn trên công cụ. Công cụ cũng hiện đúng bảng này ở mục **So sánh các mức thuế suất**, dòng đang chọn được tô đậm.

| Thuế suất | Giá chưa thuế | Tiền thuế | Tổng tiền |
| --- | --- | --- | --- |
| 0% | 1.500.000 | 0 | 1.500.000 |
| 5% | 1.428.571 | 71.429 | 1.500.000 |
| 8% | 1.388.889 | 111.111 | 1.500.000 |
| 10% | 1.363.636 | 136.364 | 1.500.000 |

Với tổng 10.000.000 đ: thuế 10% cho giá trước thuế 9.090.909 đ và tiền thuế 909.091 đ; thuế 8% cho 9.259.259 đ và 740.741 đ. Chênh nhau 168.350 đ tiền thuế chỉ vì chọn nhầm thuế suất, nên hãy xác định đúng mức trước khi xuất hoá đơn.

## VAT 8% hay 10%?

Công cụ có sẵn bốn mức 0%, 5%, 8%, 10% và ô **Khác** để nhập mức bất kỳ từ 0 đến 100%. Về mức 8%, công cụ ghi chú:

> Mức 8% là thuế suất 10% được giảm 2% theo chính sách giảm thuế GTGT của Nhà nước trong từng giai đoạn và không áp dụng cho mọi hàng hoá, dịch vụ. Hãy kiểm tra văn bản đang có hiệu lực cho mặt hàng của bạn.

Nói cách khác, mỗi mặt hàng, dịch vụ có thuế suất riêng theo quy định hiện hành, và công cụ không tự xác định thuế suất cho bạn. Cách chắc chắn nhất là xem thuế suất ghi trên hoá đơn, hỏi kế toán của doanh nghiệp, hoặc đối chiếu văn bản đang có hiệu lực cho mặt hàng của mình.

## Tính VAT ngược trên FastKit

1. Mở [Tính thuế VAT](/tinh-thue-vat).
2. Ở **Chiều tính**, chọn **Tổng tiền (đã gồm VAT) → Giá chưa thuế**.
3. Nhập vào ô **Tổng tiền thanh toán (đã gồm VAT)**. Gõ 1.500.000 hay 1500000 đều được.
4. Ở **Thuế suất**, bấm 0%, 5%, 8% hoặc 10%. Mức khác thì bấm **Khác** rồi nhập vào ô **Thuế suất khác (%)**.
5. Bảng **Kết quả** hiện **Giá chưa thuế** (in đậm), **Tiền thuế GTGT** và **Tổng tiền thanh toán**.
6. Mục **Số tiền bằng chữ** đọc tổng tiền thành chữ, ví dụ "Một triệu năm trăm nghìn đồng". Bấm **Sao chép chữ** hoặc **Sao chép số** để dán vào chứng từ.

Muốn tính xuôi để kiểm tra lại, đổi chiều tính sang **Giá chưa thuế → Tổng tiền** và nhập giá vừa tìm được. Với ví dụ 3, nhập 1.388.889 đ ở mức 8% sẽ ra đúng tổng 1.500.000 đ.

Mọi phép tính chạy trên trình duyệt, số tiền bạn nhập không được gửi đi.

## Cách làm tròn của công cụ

Tiền được làm tròn tới đồng. Khi tính ngược, công cụ làm tròn giá chưa thuế trước, sau đó lấy **tổng trừ giá chưa thuế** để ra tiền thuế. Cách này bảo đảm hai số luôn cộng lại đúng bằng tổng tiền, không lệch 1 đồng như khi làm tròn riêng từng số.

Phần mềm hoá đơn của doanh nghiệp có thể làm tròn theo cách khác, ví dụ làm tròn trên từng dòng hàng rồi mới cộng. Khi đó tổng có thể lệch vài đồng so với tính trên tổng. Kết quả của công cụ chỉ để tham khảo, không thay thế tư vấn thuế.

## Các lỗi hay gặp khi tính VAT ngược

**Lấy tổng nhân thuế suất.** Với tổng 1.500.000 đ và thuế 8%, cách sai cho tiền thuế 1.500.000 × 8% = 120.000 đ và giá trước thuế 1.380.000 đ. Kiểm tra lại: 1.380.000 × 1,08 = 1.490.400 đ, không khớp tổng. Cách đúng cho 111.111 đ tiền thuế.

**Lấy tổng nhân 0,92 hoặc 0,9.** Trừ 8% hay 10% của tổng cũng là tính trên cả phần thuế, kết quả giống hệt lỗi trên.

**Chọn nhầm thuế suất.** Như bảng ở trên, cùng một tổng nhưng 8% và 10% cho tiền thuế khác nhau đáng kể.

**Làm tròn tiền thuế trước rồi trừ ra giá.** Nên làm tròn giá trước thuế, rồi lấy tổng trừ đi, để hai con số khớp tổng.

## Công cụ liên quan

Phép chia cho (1 + thuế suất) thực chất là bài toán tính ngược phần trăm. Ô **Tính ngược** của [Tính phần trăm](/tinh-phan-tram) cũng làm được, giải thích chi tiết trong bài [cách tính phần trăm tăng giảm](/huong-dan/cach-tinh-phan-tram-tang-giam). Khi cần gửi báo giá có dòng thuế cho khách, dùng [Tạo báo giá](/tao-bao-gia). Muốn đọc một số tiền bất kỳ thành chữ, dùng [Đọc số thành chữ](/doc-so-thanh-chu).
