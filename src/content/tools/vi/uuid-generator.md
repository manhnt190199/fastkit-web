---
title: "Tạo UUID v4, v7 online, hàng loạt miễn phí | FastKit"
description: "Tạo UUID (GUID) phiên bản 4 ngẫu nhiên hoặc phiên bản 7 theo thời gian, 1 đến 1000 mã một lần, chữ hoa, bỏ gạch, thêm ngoặc. Sao chép, tải .txt nhanh."
h1: "Tạo UUID v4, v7"
lead: "Sinh mã định danh duy nhất UUID chuẩn RFC 9562 bằng bộ sinh số ngẫu nhiên an toàn của trình duyệt. Tạo một mã hay một nghìn mã chỉ trong một lần bấm."
faq:
  - q: "UUID v4 và v7 khác nhau thế nào?"
    a: "UUID v4 gồm 122 bit ngẫu nhiên, không chứa thông tin gì. UUID v7 bắt đầu bằng 48 bit thời điểm tạo (tính theo mili giây) rồi mới tới phần ngẫu nhiên, nên các mã tạo sau luôn lớn hơn mã tạo trước khi sắp xếp."
  - q: "Nên dùng v4 hay v7 làm khoá chính cơ sở dữ liệu?"
    a: "v7 thường tốt hơn: các mã mới được thêm vào cuối chỉ mục nên ghi nhanh, ít phân mảnh, lại sắp xếp được theo thời gian tạo. Dùng v4 khi bạn không muốn lộ thời điểm tạo bản ghi."
  - q: "UUID tạo ra có bị trùng không?"
    a: "Xác suất trùng thấp tới mức có thể bỏ qua. Công cụ dùng crypto.getRandomValues của trình duyệt (không dùng Math.random) để sinh phần ngẫu nhiên."
  - q: "UUID và GUID có giống nhau không?"
    a: "Giống. GUID là tên Microsoft dùng cho cùng định dạng 128 bit. Bật “Chữ hoa” và “Thêm ngoặc { }” để có kiểu viết quen thuộc trong Windows, .NET, SQL Server."
---

## Cách dùng

1. Chọn phiên bản **v4 (ngẫu nhiên)** hoặc **v7 (theo thời gian)**.
2. Nhập **số lượng** từ 1 đến 1000.
3. Tuỳ chọn định dạng: **Chữ hoa**, **Bỏ dấu gạch ngang**, **Thêm ngoặc { }**. Định dạng áp dụng ngay cho danh sách hiện tại.
4. Bấm **Tạo mới** để sinh lại, rồi **Sao chép** tất cả hoặc **Tải về .txt**.

## Cấu trúc một UUID

UUID gồm 32 chữ số hex chia thành 5 nhóm 8-4-4-4-12, ví dụ `0190a6b2-1c3d-7e4f-8a9b-0c1d2e3f4a5b`:

- Chữ số đầu của nhóm thứ ba cho biết **phiên bản** (4 hoặc 7).
- Chữ số đầu của nhóm thứ tư là **biến thể** (8, 9, a hoặc b theo chuẩn).
- Với v7, 12 chữ số hex đầu tiên là thời điểm tạo tính bằng mili giây kể từ 1/1/1970.

## Dùng UUID khi nào?

- Làm khoá chính, mã đơn hàng, mã phiên mà không cần máy chủ cấp số tăng dần.
- Đặt tên file, tên đối tượng lưu trữ không bị trùng.
- Tạo dữ liệu mẫu để kiểm thử phần mềm.

## Ghi chú

Mã được sinh ngay trên trình duyệt và không được lưu lại; tải lại trang là có danh sách mới. Công cụ chỉ nhớ các tuỳ chọn định dạng bạn chọn. Cần chuỗi bí mật để đăng nhập thay vì mã định danh? Dùng [Tạo mật khẩu](/tao-mat-khau).
