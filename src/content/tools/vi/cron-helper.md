---
title: "Giải thích biểu thức cron, xem lịch chạy crontab | FastKit"
description: "Đọc biểu thức cron 5 trường thành câu tiếng Việt dễ hiểu, kiểm tra lỗi và xem 10 lần chạy tiếp theo theo giờ Việt Nam hoặc múi giờ bất kỳ. Miễn phí."
h1: "Giải thích biểu thức cron"
lead: "Dán biểu thức crontab như 30 8 * * 1-5 để biết nó chạy lúc nào, kiểm tra cú pháp và xem trước 10 lần chạy kế tiếp theo múi giờ bạn chọn."
faq:
  - q: "Năm trường của cron là gì?"
    a: "Lần lượt là phút (0–59), giờ (0–23), ngày trong tháng (1–31), tháng (1–12 hoặc JAN–DEC) và thứ trong tuần (0–7, trong đó 0 và 7 đều là Chủ nhật, hoặc SUN–SAT)."
  - q: "Vì sao “0 0 13 * 5” chạy cả vào Thứ Sáu không phải ngày 13?"
    a: "Theo quy tắc của crontab, khi cả trường ngày trong tháng và trường thứ đều bị giới hạn, cron chạy khi khớp MỘT TRONG HAI. Muốn chạy chỉ khi cả hai cùng khớp, bạn cần thêm điều kiện trong script."
  - q: "Lịch chạy tính theo múi giờ nào?"
    a: "Mặc định là giờ Việt Nam (Asia/Ho_Chi_Minh). Cron trên máy chủ chạy theo múi giờ của máy chủ, thường là UTC, nên hãy chọn đúng múi giờ để xem lịch chính xác."
  - q: "Có hỗ trợ cron có giây hoặc ký hiệu L, W, # không?"
    a: "Không. Công cụ dùng cú pháp 5 trường chuẩn của crontab Linux. Biểu thức 6–7 trường của Quartz, Spring hay ký hiệu L, W, # sẽ được báo rõ là chưa hỗ trợ."
---

## Cách dùng

1. Nhập biểu thức vào ô **Biểu thức cron** hoặc bấm một **Ví dụ nhanh**.
2. Đọc câu diễn giải, ví dụ `30 8 * * 1-5` là “Lúc 08:30, vào Thứ Hai đến Thứ Sáu”.
3. Xem bảng từng trường với giá trị đã khai triển và khoảng cho phép.
4. Chọn **Múi giờ** để xem **10 lần chạy tiếp theo** kèm thời gian còn lại.

## Cú pháp được hỗ trợ

- `*` mọi giá trị; `5` một giá trị; `1,15` danh sách; `9-17` khoảng.
- `*/15` mỗi 15 đơn vị; `0-30/10` mỗi 10 trong khoảng; `5/20` từ 5, mỗi 20.
- Tên tháng `JAN`–`DEC`, tên thứ `SUN`–`SAT` (không phân biệt hoa thường).
- Viết tắt: `@yearly`, `@monthly`, `@weekly`, `@daily`, `@hourly`.

## Lưu ý

- Với múi giờ có đổi giờ mùa hè, giờ bị nhảy qua sẽ không được tính; mỗi bản cron xử lý trường hợp này hơi khác nhau.
- Ngày không tồn tại như 31/2 khiến cron không bao giờ chạy; công cụ sẽ báo nếu không tìm thấy lần chạy nào trong 9 năm tới.
- Cần đổi Unix timestamp sang ngày giờ? Dùng [Chuyển đổi timestamp](/chuyen-doi-timestamp).
