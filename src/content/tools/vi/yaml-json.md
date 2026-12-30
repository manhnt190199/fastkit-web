---
title: "Chuyển YAML sang JSON và JSON sang YAML online | FastKit"
description: "Chuyển YAML sang JSON và ngược lại, chọn thụt lề, rút gọn JSON. Báo lỗi đúng dòng, cột kèm giải thích tiếng Việt. Miễn phí, xử lý trên máy bạn."
h1: "Chuyển đổi YAML ↔ JSON"
lead: "Đổi file cấu hình YAML (Docker Compose, Kubernetes, CI…) sang JSON và ngược lại. Lỗi cú pháp được chỉ rõ dòng, cột và nguyên nhân thường gặp."
faq:
  - q: "Vì sao YAML báo lỗi thụt lề?"
    a: "YAML dùng thụt lề để thể hiện cấp lồng nhau: các khoá cùng cấp phải thẳng cột và chỉ được dùng dấu cách, không dùng Tab. Công cụ chỉ ra dòng, cột bị lỗi và gợi ý cách sửa."
  - q: "File có nhiều tài liệu phân cách bằng --- thì sao?"
    a: "Mỗi tài liệu được chuyển thành một phần tử, kết quả JSON là một mảng theo đúng thứ tự trong file."
  - q: "Chú thích # trong YAML có được giữ lại không?"
    a: "Không. JSON không hỗ trợ chú thích nên chú thích bị bỏ khi chuyển YAML sang JSON. Khi chuyển ngược lại, YAML được sinh ra từ dữ liệu nên cũng không có chú thích."
  - q: "Nội dung cấu hình có bị gửi đi không?"
    a: "Không. Dữ liệu được phân tích ngay trên trình duyệt của bạn. Công cụ chỉ đọc dữ liệu, không thực thi tag tuỳ chỉnh, và giới hạn số lần mở rộng alias để chống file độc hại."
---

## Cách dùng

1. Chọn chiều **YAML → JSON** hoặc **JSON → YAML**.
2. Dán nội dung hoặc bấm **Mở file .yaml** / **Mở file .json**.
3. Chọn **Thụt lề** (số dấu cách). Khi xuất JSON có thể chọn **Rút gọn** để ra một dòng.
4. Kết quả hiện ngay; sao chép, tải về, hoặc bấm **Dùng kết quả làm đầu vào** để chuyển ngược lại.

## YAML và JSON khác nhau thế nào?

Hai định dạng mô tả cùng kiểu dữ liệu: đối tượng, mảng, chuỗi, số, true/false, null. JSON chặt chẽ, dùng ngoặc và dấu nháy, hợp cho API. YAML dễ đọc, dùng thụt lề, có chú thích, anchor và alias, nên thường dùng cho file cấu hình.

## Lưu ý

- Khoá bị lặp trong cùng một đối tượng được báo lỗi thay vì âm thầm ghi đè.
- Giá trị bắt đầu bằng ký tự đặc biệt như `@`, `*`, `&` nên đặt trong dấu nháy.
- Chỉ cần làm đẹp hoặc kiểm tra JSON? Dùng [Định dạng JSON](/dinh-dang-json).
