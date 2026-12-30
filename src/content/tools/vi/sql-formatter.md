---
title: "Định dạng SQL online – làm đẹp, rút gọn câu lệnh | FastKit"
description: "Làm đẹp câu lệnh SQL cho MySQL, PostgreSQL, SQL Server, Oracle, SQLite: xuống dòng, thụt lề, chữ hoa từ khoá. Rút gọn SQL. Miễn phí, chạy trên máy bạn."
h1: "Định dạng SQL"
lead: "Dán câu lệnh SQL dài một dòng, nhận ngay bản dễ đọc với từ khoá in hoa, mỗi mệnh đề một dòng. Hoặc rút gọn SQL để nhúng vào code, log."
faq:
  - q: "Câu lệnh SQL của tôi có bị gửi lên máy chủ không?"
    a: "Không. Việc định dạng chạy hoàn toàn trong trình duyệt của bạn, câu lệnh không được gửi hay lưu ở đâu. Công cụ chỉ nhớ tuỳ chọn như hệ quản trị CSDL và kiểu thụt lề."
  - q: "Vì sao cần chọn đúng hệ quản trị CSDL?"
    a: "Mỗi hệ có cú pháp riêng: MySQL dùng dấu ` cho tên cột, SQL Server dùng [ ], PostgreSQL có chuỗi $$...$$ và toán tử ::. Chọn đúng hệ giúp công cụ nhận diện từ khoá và không báo lỗi nhầm."
  - q: "Công cụ có kiểm tra câu lệnh đúng sai không?"
    a: "Chỉ ở mức cú pháp cơ bản như thiếu dấu ngoặc. Công cụ không kết nối cơ sở dữ liệu nên không biết bảng, cột có tồn tại hay câu lệnh chạy ra kết quả gì."
  - q: "Rút gọn SQL có làm hỏng chuỗi trong dấu nháy không?"
    a: "Không. Nội dung trong '...', \"...\", `...` được giữ nguyên từng ký tự, kể cả nhiều dấu cách liền nhau. Chỉ khoảng trắng và chú thích bên ngoài chuỗi mới bị lược bỏ."
---

## Cách dùng

1. Dán câu lệnh vào ô **Câu lệnh SQL** hoặc bấm **Mở file .sql**.
2. Chọn **Hệ quản trị CSDL**: SQL chuẩn, MySQL, MariaDB, PostgreSQL, SQLite, SQL Server, Oracle, BigQuery hoặc Snowflake.
3. Chọn **Làm đẹp** hoặc **Rút gọn**. Khi làm đẹp, chọn kiểu chữ cho **Từ khoá** (IN HOA, chữ thường, giữ nguyên) và **Thụt lề** 2, 4 dấu cách hoặc Tab.
4. Kết quả hiện ngay khi gõ. Bấm **Sao chép** hoặc **Tải về .sql**.

## Làm đẹp và rút gọn khác nhau thế nào?

- **Làm đẹp**: mỗi mệnh đề `SELECT`, `FROM`, `WHERE`, `JOIN`… nằm trên một dòng, danh sách cột được thụt vào, toán tử có dấu cách hai bên. Phù hợp để đọc, review code, dán vào tài liệu.
- **Rút gọn**: bỏ chú thích `--` và `/* */`, gộp mọi khoảng trắng thành một dấu cách, đưa câu lệnh về một dòng. Gợi ý cho trình tối ưu như `/*+ INDEX(...) */` được giữ lại.

Nhiều câu lệnh cách nhau bởi dấu `;` được định dạng lần lượt, có dòng trống ở giữa.

## Lưu ý

- Câu lệnh dùng cú pháp quá riêng của một hệ có thể không định dạng được nếu chọn sai hệ. Khi báo lỗi, công cụ cho biết dòng và cột để bạn kiểm tra.
- Định dạng chỉ thay đổi khoảng trắng và chữ hoa/thường của từ khoá, không đổi tên bảng, tên cột hay giá trị.
- Làm việc với dữ liệu JSON? Dùng [Định dạng JSON](/dinh-dang-json). Cần biến danh sách mã thành `IN ('a', 'b')`? Dùng [Thêm tiền tố, hậu tố](/them-tien-to-hau-to).
