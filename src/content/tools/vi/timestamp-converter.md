---
title: "Chuyển đổi Unix timestamp sang ngày giờ Việt Nam | FastKit"
description: "Đổi Unix timestamp (giây, mili giây) sang ngày giờ và ngược lại, tự nhận đơn vị, chọn múi giờ, xem ISO 8601. Mặc định giờ Việt Nam (UTC+7)."
h1: "Chuyển đổi Unix timestamp ↔ ngày giờ"
lead: "Đổi timestamp sang ngày giờ dễ đọc theo giờ Việt Nam hoặc múi giờ bất kỳ, và đổi ngày giờ ngược lại thành timestamp. Đồng hồ timestamp hiện tại chạy trực tiếp."
faq:
  - q: "Unix timestamp là gì?"
    a: "Là số giây đã trôi qua kể từ 00:00:00 ngày 1/1/1970 theo giờ UTC. Nhiều hệ thống, cơ sở dữ liệu và API lưu thời gian dưới dạng con số này vì nó không phụ thuộc múi giờ."
  - q: "Làm sao biết timestamp tính bằng giây hay mili giây?"
    a: "Công cụ tự nhận theo số chữ số: khoảng 10 chữ số là giây, 13 chữ số là mili giây, dài hơn nữa là micro giây hoặc nano giây. Nếu cần, bạn có thể chọn đơn vị thủ công."
  - q: "Vì sao cùng một timestamp lại ra giờ khác nhau?"
    a: "Timestamp chỉ một thời điểm duy nhất trên toàn cầu, còn giờ hiển thị phụ thuộc múi giờ. Ví dụ 0 giờ UTC là 7 giờ sáng ở Việt Nam. Hãy kiểm tra ô Múi giờ."
  - q: "Việt Nam có đổi giờ mùa hè không?"
    a: "Không. Giờ Việt Nam cố định UTC+7 quanh năm. Các múi giờ như châu Âu, Mỹ có giờ mùa hè, công cụ tự tính đúng theo dữ liệu múi giờ của trình duyệt."
---

## Cách dùng

1. Phía trên là **Timestamp hiện tại** (giây và mili giây), cập nhật liên tục, có nút sao chép.
2. Chọn **Múi giờ** — mặc định Asia/Ho_Chi_Minh; danh sách có các múi giờ thường gặp và múi giờ máy bạn.
3. Ở phần **Timestamp → Ngày giờ**, dán số timestamp. Đơn vị để **Tự nhận** hoặc chọn giây, mili giây, micro giây, nano giây. Kết quả gồm ngày giờ dễ đọc, ISO 8601 theo múi giờ đã chọn, ISO 8601 UTC và khoảng cách so với hiện tại.
4. Ở phần **Ngày giờ → Timestamp**, chọn ngày giờ (theo múi giờ đã chọn) hoặc bấm **Dùng thời điểm hiện tại** để lấy timestamp tương ứng.

## Định dạng ISO 8601

ISO 8601 viết thời gian dạng `2026-12-07T09:30:00+07:00`: ngày, giờ và độ lệch so với UTC. Đây là định dạng an toàn nhất để trao đổi thời gian giữa các hệ thống vì không gây nhầm lẫn ngày/tháng.

## Lưu ý

- JavaScript tính thời gian bằng mili giây, còn PHP, MySQL, Linux thường dùng giây — nhầm đơn vị sẽ ra năm 1970 hoặc năm rất xa.
- Timestamp âm là thời điểm trước năm 1970.
- Cần lập lịch chạy định kỳ? Xem [Giải thích biểu thức cron](/giai-thich-cron).
