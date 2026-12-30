---
title: "Chuyển JSON sang CSV, CSV sang JSON online | FastKit"
description: "Chuyển mảng JSON sang CSV mở được bằng Excel và ngược lại. Hỗ trợ dấu phẩy, chấm phẩy, tab, làm phẳng đối tượng lồng nhau, BOM UTF-8 cho tiếng Việt."
h1: "Chuyển đổi JSON ↔ CSV"
lead: "Đổi dữ liệu JSON từ API thành bảng CSV để mở bằng Excel, Google Sheets, hoặc đổi file CSV thành JSON để dùng trong code. Xử lý ngay trên máy bạn."
faq:
  - q: "Mở file CSV bằng Excel bị lỗi font tiếng Việt thì sao?"
    a: "Hãy bật tuỳ chọn “Thêm BOM UTF-8 khi tải về”. BOM là vài byte ở đầu file giúp Excel nhận ra file dùng mã UTF-8 nên hiển thị đúng chữ có dấu."
  - q: "Nên chọn dấu phẩy hay chấm phẩy?"
    a: "Excel đặt vùng Việt Nam thường dùng dấu phẩy làm dấu thập phân nên đọc CSV phân cách bằng chấm phẩy dễ hơn. Nếu mở file thấy mọi dữ liệu dồn vào một cột, hãy xuất lại với dấu chấm phẩy."
  - q: "Đối tượng lồng nhau được xử lý thế nào?"
    a: "Khi bật làm phẳng, {\"diaChi\": {\"tinh\": \"Huế\"}} thành cột diaChi.tinh. Mảng được ghi nguyên dạng JSON trong một ô. Chiều ngược lại có thể ghép các cột a.b thành đối tượng lồng nhau."
  - q: "Số điện thoại bắt đầu bằng 0 có bị mất số 0 không?"
    a: "Không. Khi đổi CSV sang JSON, số có số 0 ở đầu như 0912… được giữ nguyên dạng chuỗi. Chỉ số bình thường và true/false mới được đổi kiểu nếu bạn bật tuỳ chọn nhận kiểu."
---

## Cách dùng

1. Chọn chiều **JSON → CSV** hoặc **CSV → JSON**.
2. Dán dữ liệu hoặc bấm **Mở file .json** / **Mở file .csv**.
3. JSON → CSV: chọn **Dấu phân cách** (phẩy, chấm phẩy, tab), bật **Làm phẳng đối tượng lồng nhau** và **Thêm BOM UTF-8** nếu sẽ mở bằng Excel.
4. CSV → JSON: dấu phân cách để **Tự nhận** hoặc chọn tay; chọn **Hàng đầu là tiêu đề cột**, **Nhận số, true/false**, **Ghép cột a.b thành đối tượng lồng nhau**.
5. Sao chép hoặc tải kết quả về. Bấm **Dùng kết quả làm đầu vào** để chuyển ngược lại kiểm tra.

## CSV được ghi theo chuẩn nào?

Công cụ ghi CSV theo RFC 4180: ô chứa dấu phân cách, dấu nháy kép, xuống dòng hoặc khoảng trắng đầu/cuối được bọc trong `"…"`, dấu `"` bên trong được nhân đôi thành `""`. Nhờ vậy địa chỉ có dấu phẩy hay ghi chú nhiều dòng không làm lệch cột.

## Lưu ý

- JSON đầu vào cần là một mảng các đối tượng, hoặc một đối tượng đơn lẻ.
- Các cột là hợp của mọi khoá trong mảng; phần tử thiếu khoá sẽ có ô trống.
- Dữ liệu được xử lý trên trình duyệt, không tải lên máy chủ.
- Cần kiểm tra cú pháp JSON trước? Dùng [Định dạng JSON](/dinh-dang-json).
