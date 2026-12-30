---
title: "Cách tính lãi tiết kiệm ngân hàng theo ngày | FastKit"
description: "Công thức tính lãi gửi tiết kiệm theo số ngày thực gửi chia 365, tái tục gốc + lãi hay chỉ gốc, gửi góp hằng tháng. Ví dụ 100 triệu kỳ hạn 6 tháng."
h1: "Cách tính lãi tiết kiệm ngân hàng: kỳ hạn, tái tục và gửi góp"
lead: "Dành cho người sắp mở sổ tiết kiệm, đang so sánh kỳ hạn 6 tháng với 12 tháng hay muốn biết nên tái tục cả lãi hay rút lãi. Bạn sẽ tự tính được tiền lãi tới từng đồng và đọc đúng các con số trước khi ra quầy."
tools: [savings-calculator, loan-calculator, percentage-calculator]
published: "2026-12-25"
updated: "2026-12-25"
faq:
  - q: "Gửi 100 triệu kỳ hạn 6 tháng được bao nhiêu tiền lãi?"
    a: "Phụ thuộc lãi suất và số ngày thực gửi. Với lãi suất giả định 5%/năm, gửi từ 01/01/2027 đến 01/07/2027 (181 ngày), tiền lãi là 100.000.000 × 5% × 181 ÷ 365 = 2.479.452 đ."
  - q: "Vì sao cùng kỳ hạn 6 tháng mà tiền lãi mỗi lần khác nhau?"
    a: "Vì lãi tính theo số ngày thực tế. Kỳ từ 01/01/2027 có 181 ngày, kỳ từ 01/07/2027 có 184 ngày, nên với cùng 100 triệu và 5%/năm, tiền lãi lần lượt là 2.479.452 đ và 2.520.548 đ."
  - q: "Tái tục gốc + lãi lợi hơn rút lãi bao nhiêu?"
    a: "Ví dụ 100 triệu, 5%/năm, kỳ 6 tháng, gửi 4 kỳ từ 01/01/2027: tái tục cả gốc và lãi được 10.396.035 đ tiền lãi, rút lãi mỗi kỳ được 10.013.699 đ. Thực tế lãi suất mỗi kỳ tái tục theo biểu lãi suất ngày tái tục."
  - q: "Rút trước hạn thì tiền lãi tính thế nào?"
    a: "Phần lớn ngân hàng chỉ trả lãi suất không kỳ hạn rất thấp khi rút trước hạn, theo điều khoản của từng ngân hàng. Công cụ không tính trường hợp này."
  - q: "Công cụ có cập nhật lãi suất các ngân hàng không?"
    a: "Không. Bạn tự nhập lãi suất theo biểu lãi suất ngân hàng niêm yết tại ngày gửi. Các lãi suất trong bài chỉ là số giả định để minh hoạ cách tính."
---

## Lãi tiết kiệm được tính thế nào

Phần lớn ngân hàng tại Việt Nam tính lãi tiền gửi theo **số ngày thực gửi**, với năm quy ước 365 ngày. Công cụ [Tính lãi tiết kiệm](/tinh-lai-tiet-kiem) dùng đúng công thức:

**Tiền lãi = Số tiền gửi × Lãi suất năm × Số ngày thực gửi ÷ 365**, làm tròn tới đồng.

Ba điểm cần nắm:

- **Lãi suất ghi theo năm.** “5%/năm kỳ hạn 6 tháng” không có nghĩa là được 5% sau 6 tháng, mà khoảng một nửa.
- **Số ngày tính theo lịch thật.** Kỳ hạn tháng được cộng theo lịch dương: gửi ngày 01/01 kỳ 6 tháng thì đáo hạn 01/07; gửi 31/01 kỳ 1 tháng thì đáo hạn 28/02 (hoặc 29/02 năm nhuận).
- **Năm nhuận có 366 ngày** nhưng vẫn chia cho 365, nên kỳ 12 tháng trùng năm nhuận được thêm một ngày lãi.

Tất cả lãi suất trong bài là **số giả định** để minh hoạ, không phải lãi suất của ngân hàng nào. Trước khi gửi, hãy xem biểu lãi suất ngân hàng niêm yết tại ngày gửi.

## Ví dụ: 100 triệu, kỳ hạn 6 tháng

Giả định lãi suất 5%/năm, gửi ngày 01/01/2027:

1. Ngày đáo hạn: 01/07/2027, cách ngày gửi **181 ngày**.
2. Tiền lãi: 100.000.000 × 5% × 181 ÷ 365 = **2.479.452 đ**.
3. Tổng nhận khi tất toán: **102.479.452 đ**.

Cũng 100 triệu, 5%/năm, kỳ 6 tháng nhưng gửi ngày 01/07/2027: đáo hạn 01/01/2028, **184 ngày**, tiền lãi **2.520.548 đ**. Hai nửa năm dài ngắn khác nhau nên tiền lãi chênh hơn 41.000 đ dù mọi điều kiện khác giống hệt.

Ảnh hưởng của năm nhuận, cùng 100 triệu và 5%/năm kỳ 12 tháng:

| Ngày gửi | Đáo hạn | Số ngày | Tiền lãi |
|---|---|---|---|
| 01/01/2027 | 01/01/2028 | 365 | 5.000.000 đ |
| 01/01/2028 | 01/01/2029 | 366 | 5.013.699 đ |

## Tái tục: gốc + lãi hay chỉ gốc

Khi sổ đến hạn mà bạn không rút, ngân hàng thường **tái tục** sang kỳ mới. Có hai kiểu:

- **Tái tục cả gốc và lãi**: tiền lãi kỳ trước nhập vào gốc, kỳ sau tính lãi trên số lớn hơn. Đây chính là **lãi kép**.
- **Tái tục gốc, rút lãi**: mỗi kỳ bạn nhận lãi ra, gốc giữ nguyên.

Ví dụ 100 triệu, giả định 5%/năm cho mọi kỳ, kỳ hạn 6 tháng, gửi 4 kỳ liên tiếp từ 01/01/2027:

| Kỳ | Từ ngày | Số ngày | Gốc + lãi: tiền gốc kỳ | Gốc + lãi: lãi | Chỉ gốc: lãi |
|---|---|---|---|---|---|
| 1 | 01/01/2027 | 181 | 100.000.000 | 2.479.452 | 2.479.452 |
| 2 | 01/07/2027 | 184 | 102.479.452 | 2.583.044 | 2.520.548 |
| 3 | 01/01/2028 | 182 | 105.062.496 | 2.619.366 | 2.493.151 |
| 4 | 01/07/2028 | 184 | 107.681.862 | 2.714.173 | 2.520.548 |
| **Tổng** | | **731** | | **10.396.035** | **10.013.699** |

Sau 2 năm, tái tục cả lãi được thêm 382.336 đ. Công cụ còn hiện **Lợi suất bình quân năm (trên gốc ban đầu)**: 5,19% với tái tục gốc + lãi và 5% với rút lãi.

Lưu ý quan trọng: bảng trên giả định lãi suất không đổi. Thực tế mỗi lần tái tục, ngân hàng áp dụng lãi suất niêm yết tại ngày tái tục, có thể cao hơn hoặc thấp hơn.

### So với một kỳ hạn dài

Nếu cùng 5%/năm, gửi thẳng kỳ 24 tháng từ 01/01/2027 cũng được 731 ngày, tiền lãi 10.013.699 đ, bằng đúng phương án rút lãi mỗi 6 tháng. Vì vậy khi so kỳ ngắn tái tục với kỳ dài, điều quyết định là **chênh lệch lãi suất giữa hai kỳ hạn** tại thời điểm gửi, chứ không chỉ việc lãi có được nhập gốc hay không. Hãy nhập lãi suất thật của từng kỳ hạn vào công cụ để so.

## Gửi góp hằng tháng

Với chế độ **Gửi góp hằng tháng**, công cụ coi mỗi lần góp là một khoản tiền gửi riêng, hưởng **lãi đơn** từ ngày góp tới ngày đáo hạn chung. Lần góp đầu vào ngày gửi, các lần sau cách nhau 1 tháng.

Ví dụ góp 2.000.000 đ mỗi tháng trong 12 tháng, giả định 5%/năm, bắt đầu 01/01/2027, đáo hạn chung 01/01/2028:

| Lần | Ngày góp | Số ngày tới đáo hạn | Tiền lãi |
|---|---|---|---|
| 1 | 01/01/2027 | 365 | 100.000 đ |
| 2 | 01/02/2027 | 334 | 91.507 đ |
| 6 | 01/06/2027 | 214 | 58.630 đ |
| 12 | 01/12/2027 | 31 | 8.493 đ |

Tổng gốc đã góp 24.000.000 đ, tổng lãi **652.602 đ**, nhận về 24.652.602 đ. Tiền lãi thấp hơn nhiều so với gửi một lần 24 triệu vì các khoản góp sau nằm trong sổ ít ngày hơn. Sản phẩm tiết kiệm tích luỹ của từng ngân hàng có thể có quy định khác.

## Cách dùng công cụ từng bước

1. Mở [Tính lãi tiết kiệm](/tinh-lai-tiet-kiem). Ở **Hình thức gửi**, chọn **Gửi có kỳ hạn** hoặc **Gửi góp hằng tháng**.
2. Nhập **Số tiền gửi** và **Lãi suất (%/năm)** theo biểu lãi suất của ngân hàng bạn định gửi.
3. Chọn **Kỳ hạn** 1, 3, 6, 9, 12, 18, 24 hoặc 36 tháng; chọn **Khác…** để nhập số tháng tùy ý. Chọn **Ngày gửi**.
4. Muốn tính nhiều kỳ, tăng **Số kỳ gửi liên tiếp** (1 là không tái tục) và chọn ở **Khi đến hạn**: **Tái tục cả gốc và lãi** hoặc **Tái tục gốc, rút lãi**.
5. Đọc **Tiền lãi**, **Tổng nhận khi tất toán**, **Ngày đáo hạn** và bảng **Chi tiết từng kỳ**.
6. Với gửi góp, nhập **Số tiền gửi ban đầu (không bắt buộc)**, **Số tiền góp mỗi tháng** và **Số tháng gửi góp**, rồi xem **Chi tiết từng lần gửi**.

## Lỗi thường gặp

- **Lấy lãi suất năm nhân thẳng với số tiền** cho kỳ 6 tháng: 100 triệu × 5% = 5 triệu là lãi cả năm, không phải 6 tháng.
- **Tính theo tháng chia đều 30 ngày**: kỳ 6 tháng có thể là 181, 182 hay 184 ngày tùy ngày gửi.
- **Mặc định lãi suất kỳ tái tục giống kỳ đầu**: lãi suất kỳ sau theo biểu lãi suất ngày tái tục.
- **Quên rằng rút trước hạn thường chỉ được lãi không kỳ hạn**: tính toán của công cụ chỉ đúng khi bạn giữ sổ đến ngày đáo hạn.
- **So sánh khi chưa đọc điều khoản**: cách đếm ngày, làm tròn, phí và quy định tái tục tùy từng ngân hàng, nên kết quả thật có thể lệch vài đồng hoặc hơn.

Kết quả là ước tính tham khảo; số tiền chính xác theo hợp đồng tiền gửi và sao kê của ngân hàng.

## Đi vay thì tính khác

Nếu bạn đang cân nhắc giữa gửi tiết kiệm và trả bớt nợ, dùng [Tính lãi vay](/tinh-lai-vay). Công cụ này tính lãi tháng = dư nợ × lãi suất năm ÷ 12, theo dư nợ giảm dần hoặc trả góp đều, kèm lịch trả nợ. Muốn biết lợi nhuận tăng bao nhiêu phần trăm, dùng [Tính phần trăm](/tinh-phan-tram). Để lập kế hoạch tiết kiệm từ thu nhập thực nhận, xem [cách tính lương Gross sang Net](/huong-dan/cach-tinh-luong-gross-net).

Mọi phép tính chạy trên trình duyệt. Số tiền bạn nhập không được gửi lên máy chủ.
