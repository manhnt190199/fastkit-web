---
title: "Tính lãi vay ngân hàng, lịch trả nợ | FastKit"
description: "Tính lãi vay theo dư nợ giảm dần hoặc trả góp đều, có lãi suất ưu đãi những tháng đầu rồi thả nổi. Xem lịch trả nợ từng tháng, tải về CSV."
h1: "Tính lãi vay ngân hàng và lịch trả nợ hằng tháng"
lead: "Nhập số tiền vay, thời hạn và lãi suất để biết mỗi tháng phải trả bao nhiêu, tổng tiền lãi và lịch trả nợ chi tiết. Hỗ trợ lãi ưu đãi những tháng đầu, sau đó thả nổi."
faq:
  - q: "Dư nợ giảm dần và trả góp đều khác nhau thế nào?"
    a: "Dư nợ giảm dần trả gốc đều mỗi tháng, lãi tính trên dư nợ còn lại nên tháng đầu trả nhiều nhất và giảm dần. Trả góp đều giữ tổng gốc + lãi mỗi tháng bằng nhau; với cùng lãi suất, tổng tiền lãi của cách này cao hơn một chút vì gốc được trả chậm hơn ở giai đoạn đầu."
  - q: "Lãi suất ưu đãi được tính như thế nào?"
    a: "Trong số tháng ưu đãi, lãi tính theo lãi suất ưu đãi; từ tháng kế tiếp áp dụng lãi suất thả nổi bạn nhập. Với trả góp đều, số tiền trả mỗi tháng được tính lại cho dư nợ và số tháng còn lại khi lãi suất thay đổi."
  - q: "Vì sao kết quả khác lịch trả nợ của ngân hàng?"
    a: "Công cụ tính lãi tháng = dư nợ × lãi suất năm ÷ 12. Nhiều ngân hàng tính theo số ngày thực tế trong tháng chia 365, có thể thu thêm phí trả nợ trước hạn hoặc bảo hiểm khoản vay, và lãi thả nổi thay đổi theo từng kỳ điều chỉnh."
  - q: "Tôi có thể mở lịch trả nợ bằng Excel không?"
    a: "Có. Bấm “Tải CSV (Excel)” để tải bảng lịch trả nợ, file dùng mã hoá UTF-8 nên hiển thị đúng tiếng Việt."
---

## Cách dùng

1. Nhập **số tiền vay** (gõ "1.000.000.000" hay "1000000000" đều được), **thời hạn** theo năm hoặc tháng và **lãi suất năm**.
2. Chọn cách trả: **dư nợ giảm dần** hoặc **trả góp đều hằng tháng**.
3. Nếu khoản vay có lãi ưu đãi, đánh dấu ô ưu đãi rồi nhập số tháng và lãi suất ưu đãi; ô lãi suất phía trên khi đó là lãi thả nổi sau ưu đãi.
4. Xem số tiền tháng đầu, tổng lãi, lịch trả nợ từng tháng và tải về CSV nếu cần.

## Công thức tính lãi vay

- **Lãi tháng** = dư nợ đầu tháng × lãi suất năm ÷ 12, làm tròn tới đồng.
- **Dư nợ giảm dần**: gốc mỗi tháng = số tiền vay ÷ số tháng; tháng cuối trả nốt phần lẻ để tổng gốc đúng bằng số tiền vay.
- **Trả góp đều**: số tiền mỗi tháng A = P × i ÷ (1 − (1 + i)^−n), với P là dư nợ, i là lãi suất tháng, n là số tháng còn lại. Gốc tháng = A − lãi tháng.

Ví dụ: vay 120 triệu đồng trong 12 tháng, lãi 12%/năm theo dư nợ giảm dần → mỗi tháng trả 10 triệu tiền gốc, lãi tháng đầu 1.200.000 đ, tháng cuối 100.000 đ, tổng lãi 7.800.000 đ. Cùng khoản vay 100 triệu đồng, trả góp đều, mỗi tháng trả khoảng 8.884.879 đ.

## Lưu ý

- Kết quả chỉ là **ước tính** để so sánh phương án, không phải đề nghị cho vay hay tư vấn tài chính. Lịch trả nợ chính thức do ngân hàng cung cấp.
- Lãi thả nổi thường bằng lãi suất cơ sở cộng biên độ và thay đổi theo kỳ; hãy thử vài mức lãi suất để thấy rủi ro khi lãi tăng.
- Muốn so sánh với gửi tiết kiệm, dùng [Tính lãi tiết kiệm](/tinh-lai-tiet-kiem); cần biết thu nhập thực nhận để lên kế hoạch trả nợ, xem [Tính lương Gross Net](/tinh-luong-gross-net).
