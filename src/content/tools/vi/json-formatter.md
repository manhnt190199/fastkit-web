---
title: "Định dạng JSON online, kiểm tra lỗi JSON | FastKit"
description: "Làm đẹp JSON với thụt lề 2, 4 dấu cách hoặc tab, rút gọn, sắp xếp khoá và báo lỗi đúng dòng, cột. Giữ nguyên số lớn. Miễn phí, dữ liệu không rời máy."
h1: "Định dạng JSON online"
lead: "Dán JSON để làm đẹp, rút gọn hoặc kiểm tra lỗi cú pháp. Khi JSON sai, công cụ chỉ rõ dòng, cột và lý do bằng lời dễ hiểu."
faq:
  - q: "Công cụ báo lỗi JSON như thế nào?"
    a: "Công cụ có bộ phân tích JSON riêng nên chỉ đúng dòng và cột bị lỗi, kèm đoạn trích có dấu ^ ở vị trí sai và lời giải thích như “dấu phẩy thừa trước dấu đóng”, “JSON chỉ dùng nháy kép”, “JSON không hỗ trợ chú thích”."
  - q: "Số lớn như ID 19 chữ số có bị làm tròn không?"
    a: "Không. Nhiều công cụ dùng JSON.parse của JavaScript nên số như 12345678901234567890 bị làm tròn. FastKit giữ nguyên văn bản gốc của từng số và từng chuỗi (kể cả \\u00e9), chỉ thay đổi khoảng trắng và thứ tự khoá nếu bạn chọn."
  - q: "Sắp xếp khoá hoạt động ra sao?"
    a: "Các khoá trong mọi đối tượng, kể cả đối tượng lồng nhau, được xếp theo thứ tự mã ký tự (A → Z). Thứ tự phần tử trong mảng giữ nguyên vì nó có ý nghĩa."
  - q: "Dữ liệu JSON của tôi có an toàn không?"
    a: "JSON được phân tích ngay trong trình duyệt, không gửi lên máy chủ, không dùng eval nên không có đoạn mã nào trong dữ liệu được thực thi. Bạn có thể yên tâm dán cả dữ liệu nội bộ, token thử nghiệm."
  - q: "File JSON lớn có dùng được không?"
    a: "Được, tối đa 5 triệu ký tự (mở file tối đa 10 MB). Khi dữ liệu trên 200.000 ký tự, bấm “Xử lý” để định dạng thay vì tự cập nhật khi gõ."
---

## Cách dùng

1. Dán JSON vào ô **JSON đầu vào** hoặc bấm **Mở file .json**.
2. Chọn **Làm đẹp** (thụt lề 2 dấu cách, 4 dấu cách hoặc Tab) hay **Rút gọn** (bỏ toàn bộ khoảng trắng thừa).
3. Bật **Sắp xếp khoá A → Z** nếu muốn thứ tự khoá ổn định, dễ so sánh.
4. Nếu JSON hợp lệ, bạn thấy thông báo xanh kèm dung lượng trước và sau. Nếu có lỗi, khung đỏ chỉ ra dòng, cột và nguyên nhân.
5. **Sao chép** kết quả hoặc **Tải về .json**.

## Lỗi JSON thường gặp

| Lỗi | Ví dụ sai | Cách sửa |
| --- | --- | --- |
| Dấu phẩy cuối | `[1, 2, ]` | Bỏ dấu phẩy trước `]` hoặc `}` |
| Nháy đơn | `{'a': 1}` | Dùng nháy kép `"a"` |
| Khoá không có nháy | `{a: 1}` | Viết `{"a": 1}` |
| Chú thích | `// ghi chú` | Xoá chú thích, JSON không hỗ trợ |
| Số bắt đầu bằng 0 | `007` | Viết `7` hoặc để trong chuỗi `"007"` |
| Xuống dòng trong chuỗi | chuỗi bị ngắt dòng | Thay bằng `\n` |

## Khi nào cần định dạng JSON?

- Đọc phản hồi API, file cấu hình, log một dòng dài cho dễ nhìn.
- Rút gọn JSON trước khi nhúng vào mã, gửi qua tham số hoặc lưu vào cơ sở dữ liệu.
- Sắp xếp khoá cho hai bản JSON rồi đưa vào [So sánh văn bản](/so-sanh-van-ban) để tìm khác biệt.
- Cần mã hoá JSON để truyền qua URL hay header? Dùng tiếp [Mã hoá Base64](/ma-hoa-base64) hoặc [Mã hoá URL](/ma-hoa-url).
