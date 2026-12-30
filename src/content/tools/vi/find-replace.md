---
title: "Tìm và thay thế văn bản hàng loạt, hỗ trợ regex | FastKit"
description: "Tìm và thay thế từ, cụm từ trong văn bản dài; phân biệt hoa thường, nguyên từ, biểu thức chính quy với nhóm $1. Đếm và tô sáng chỗ khớp ngay trên máy."
h1: "Tìm và thay thế"
lead: "Đổi hàng loạt một từ, một cụm từ hay một mẫu phức tạp trong văn bản. Xem ngay có bao nhiêu chỗ khớp và chúng nằm ở đâu trước khi sao chép kết quả."
faq:
  - q: "“Chỉ khớp nguyên từ” có hiểu chữ có dấu không?"
    a: "Có. Công cụ coi mọi chữ cái Unicode là một phần của từ, nên tìm “Hà” sẽ không khớp vào giữa “Hàn”. Nhiều công cụ khác dùng \\b nên bị sai với tiếng Việt."
  - q: "Dùng nhóm $1, $2 thế nào?"
    a: "Bật “Dùng biểu thức chính quy”, đặt phần cần giữ trong ngoặc tròn. Ví dụ tìm (\\d+)k, thay bằng $1.000đ sẽ đổi “50k” thành “50.000đ”. Ở chế độ tìm chuỗi thường, ký tự $ được giữ nguyên văn."
  - q: "Vì sao báo biểu thức chạy quá lâu?"
    a: "Một số mẫu lồng nhau như (a+)+ có thể khiến máy thử hàng tỉ cách khớp. Công cụ chạy regex trong một luồng riêng và dừng sau 3 giây để trang không bị treo. Hãy viết lại mẫu đơn giản hơn."
  - q: "Văn bản có được lưu lại không?"
    a: "Không. Văn bản chỉ nằm trong trình duyệt của bạn; trang chỉ nhớ các ô tuỳ chọn."
---

## Cách dùng

1. Dán văn bản vào ô **Văn bản** hoặc mở file .txt.
2. Gõ nội dung cần tìm vào ô **Tìm** và nội dung mới vào ô **Thay bằng** (để trống nếu muốn xoá).
3. Chọn **Phân biệt hoa thường**, **Chỉ khớp nguyên từ** hoặc **Dùng biểu thức chính quy** khi cần.
4. Xem số chỗ khớp và phần tô sáng, rồi sao chép hoặc tải kết quả. Bấm **Dùng kết quả làm văn bản gốc** để thay tiếp lượt khác.

## Một số mẫu regex hay dùng

- `\s{2,}` → một dấu cách: gộp khoảng trắng thừa.
- `(\d{4})-(\d{2})-(\d{2})` → `$3/$2/$1`: đổi ngày 2026-12-07 thành 07/12/2026.
- `(\d+)k\b` → `$1.000đ`: đổi “50k” thành “50.000đ”.

Muốn thêm ký tự vào đầu mọi dòng, hãy dùng [Thêm tiền tố, hậu tố](/them-tien-to-hau-to).

## Lưu ý

- Phần tô sáng chỉ hiển thị 100.000 ký tự và 5.000 chỗ khớp đầu tiên; kết quả thay thế luôn đầy đủ.
- Regex theo cú pháp JavaScript. Muốn thử mẫu kỹ hơn, xem từng nhóm khớp? Dùng [Kiểm tra regex](/kiem-tra-regex).
