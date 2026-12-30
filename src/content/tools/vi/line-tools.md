---
title: "Thêm ký tự đầu dòng, cuối dòng, đánh số dòng | FastKit"
description: "Thêm tiền tố, hậu tố cho từng dòng, đánh số thứ tự, nối các dòng bằng dấu phẩy kèm nháy cho SQL IN, hoặc tách chuỗi thành nhiều dòng. Miễn phí."
h1: "Thêm tiền tố, hậu tố, nối và tách dòng"
lead: "Thêm cùng một đoạn chữ vào đầu hoặc cuối mỗi dòng, đánh số 1, 2, 3…, gộp danh sách thành một dòng ('a', 'b', 'c') hoặc tách chuỗi có dấu phẩy thành từng dòng."
faq:
  - q: "Làm sao tạo danh sách cho câu lệnh SQL IN?"
    a: "Dán danh sách mỗi dòng một giá trị, chọn “Nối các dòng” rồi bấm mẫu “SQL IN”. Kết quả có dạng ('An', 'Bình', 'O''Brien'): mỗi giá trị nằm trong nháy đơn, dấu nháy bên trong được nhân đôi đúng chuẩn SQL."
  - q: "Định dạng số thứ tự thế nào?"
    a: "Ô “Mẫu số thứ tự” dùng {n} làm chỗ đặt số, ví dụ “{n}. ” cho 1. 2. 3., “[{n}] ” cho [1] [2], “Câu {n}: ” cho Câu 1:. Có thể chọn số bắt đầu và thêm số 0 phía trước (01, 02… 10)."
  - q: "Muốn dùng xuống dòng hoặc tab làm dấu phân cách thì gõ gì?"
    a: "Gõ \\n cho xuống dòng và \\t cho tab vào ô phân cách. Ví dụ tách theo \\t để chuyển một hàng copy từ Excel thành nhiều dòng."
  - q: "Văn bản có được lưu không?"
    a: "Không. Mọi xử lý chạy trên máy bạn; trang chỉ nhớ các tuỳ chọn như tiền tố, dấu phân cách."
---

## Cách dùng

1. Dán văn bản vào ô, mỗi dòng một mục.
2. Chọn thao tác:
   - **Thêm tiền tố / hậu tố**: gõ phần thêm vào đầu và cuối dòng, bật **Đánh số dòng** nếu cần.
   - **Nối các dòng**: chọn dấu phân cách, kiểu dấu nháy bao mỗi mục và chuỗi mở/kết thúc.
   - **Tách thành dòng**: nhập ký tự phân cách, ví dụ dấu phẩy.
3. Kết quả cập nhật ngay; sao chép hoặc tải về .txt.

## Ví dụ thường gặp

- Thêm `- ` vào đầu mỗi dòng để thành danh sách gạch đầu dòng.
- Thêm `@example.com` vào cuối danh sách tên đăng nhập.
- Nối danh sách mã đơn hàng thành `('DH01', 'DH02')` để dán vào câu lệnh `WHERE ma IN …`.
- Tách chuỗi “Hà Nội, Huế, Đà Nẵng” thành ba dòng.

## Lưu ý

- “Bỏ qua dòng trống” giúp dòng trống không bị thêm ký tự hay chiếm số thứ tự.
- Kết quả nối dòng là chuỗi văn bản, hãy kiểm tra lại trước khi chạy trên cơ sở dữ liệu thật. Muốn làm đẹp cả câu lệnh, dùng [Định dạng SQL](/dinh-dang-sql).
- Cần sắp xếp hoặc bỏ dòng trùng trước? Dùng [Sắp xếp dòng](/sap-xep-dong).
