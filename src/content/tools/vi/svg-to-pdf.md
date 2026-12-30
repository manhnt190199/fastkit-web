---
title: "Chuyển SVG sang PDF online, giữ nét vector | FastKit"
description: "Đổi SVG thành PDF vector in sắc nét mọi cỡ. Chọn khổ theo SVG, A4, A3, Letter; gộp nhiều SVG thành một PDF. SVG được làm sạch, xử lý trên trình duyệt."
h1: "Chuyển SVG sang PDF"
lead: "Đổi logo, sơ đồ, bản vẽ SVG thành file PDF để in hoặc gửi cho người không mở được SVG. Đường nét được giữ ở dạng vector nên phóng to hay in khổ lớn vẫn sắc nét."
faq:
  - q: "PDF có giữ nét vector của SVG không?"
    a: "Có. Mỗi đường path, hình, màu tô và dải màu chuyển được vẽ lại thành lệnh vector trong PDF, không chụp thành ảnh. Phóng to trong trình đọc PDF hay in khổ lớn vẫn sắc nét."
  - q: "Vì sao chữ trong PDF bị đổi phông hoặc lỗi dấu?"
    a: "PDF tạo ra dùng các phông chuẩn có sẵn, không nhúng phông riêng của SVG. Phông lạ sẽ bị thay, và chữ có dấu tiếng Việt có thể hiển thị sai. Cách chắc chắn nhất là chuyển chữ thành đường (Create Outlines / Object to Path) trước khi xuất SVG."
  - q: "SVG có kích thước bằng mm hoặc chỉ có viewBox thì sao?"
    a: "Công cụ đọc width/height với mọi đơn vị (px, pt, mm, cm, in) và tự tính theo viewBox khi thiếu. Chọn khổ Theo kích thước SVG thì trang PDF có đúng kích thước đó."
  - q: "Hiệu ứng nào không được hỗ trợ?"
    a: "Bộ lọc (filter) như đổ bóng, làm mờ và mặt nạ (mask) chưa được hỗ trợ nên bị bỏ qua. Ảnh nhúng chỉ giữ được PNG, JPEG nhúng trực tiếp trong file; ảnh liên kết ra ngoài bị bỏ."
  - q: "Gộp nhiều SVG thành một PDF được không?"
    a: "Được. Thả nhiều file, sắp xếp thứ tự bằng nút lên/xuống rồi chọn Gộp thành một PDF — mỗi SVG một trang. Hoặc chọn Mỗi SVG một PDF và tải về dạng .zip."
  - q: "SVG có chứa mã độc thì sao?"
    a: "SVG được làm sạch trước khi chuyển: bỏ script, thuộc tính sự kiện, liên kết và mọi tài nguyên bên ngoài. File được xử lý trên trình duyệt của bạn, không tải lên máy chủ và không tải gì từ mạng."
---

## Cách chuyển SVG sang PDF

1. Thả một hoặc nhiều file SVG vào khung phía trên.
2. Sắp xếp thứ tự nếu có nhiều file.
3. Chọn **Khổ trang**: *Theo kích thước SVG*, A4, A3 hoặc Letter. Với khổ giấy, chọn hướng (tự động, dọc, ngang) và lề.
4. Nhiều file thì chọn **Gộp thành một PDF** hoặc **Mỗi SVG một PDF**.
5. Bấm **Tạo PDF** rồi tải file về.

## Chọn khổ trang thế nào?

- **Theo kích thước SVG**: trang PDF đúng bằng kích thước khai báo trong SVG. Hợp khi gửi bản vẽ cho nhà in hoặc chèn vào tài liệu khác.
- **A4, A3, Letter**: SVG được co giãn vừa trong lề, giữ tỉ lệ và căn giữa. Hợp khi muốn in ngay trên máy in văn phòng. Hướng *Tự động* xoay ngang trang cho hình nằm ngang.

## Lưu ý

- Chữ dùng phông riêng hoặc có dấu tiếng Việt: nên chuyển thành đường trong phần mềm thiết kế trước.
- Filter (đổ bóng, làm mờ) và mask bị bỏ qua; dải màu chuyển, clip-path, pattern được giữ.
- Muốn ảnh PNG từ SVG thay vì PDF, dùng [SVG sang PNG](/svg-sang-png). Gộp ảnh chụp, ảnh scan thành PDF: [Ảnh sang PDF](/anh-sang-pdf). Cần tạo SVG từ ảnh: [Chuyển ảnh sang SVG](/anh-sang-svg).
