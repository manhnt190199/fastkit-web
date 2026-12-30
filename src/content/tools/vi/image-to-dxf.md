---
title: "Chuyển ảnh sang DXF online cho CNC, laser | FastKit"
description: "Đổi logo, bản vẽ JPG, PNG thành file DXF đơn vị mm cho AutoCAD, máy cắt laser, CNC. Chỉnh ngưỡng, lọc chấm nhỏ, đặt kích thước. Không tải ảnh lên."
h1: "Chuyển ảnh sang DXF"
lead: "Tách hình đen trắng từ ảnh, vẽ thành các đường viền khép kín và xuất file DXF theo đúng kích thước milimét bạn chọn — để mở trong phần mềm CAD hay phần mềm điều khiển máy cắt."
faq:
  - q: "File DXF tạo ra mở bằng phần mềm nào?"
    a: "File dùng định dạng DXF R12 dạng văn bản — phiên bản lâu đời mà hầu hết phần mềm CAD/CAM đọc được, như AutoCAD, LibreCAD hay Inkscape. Hãy mở thử trong phần mềm của bạn và kiểm tra kích thước trước khi cắt thật."
  - q: "Đơn vị và gốc toạ độ trong file là gì?"
    a: "Đơn vị là milimét. Bạn chọn chiều rộng hoặc chiều cao của phần hình (không tính khoảng trắng quanh hình), chiều còn lại tính theo tỉ lệ. Gốc toạ độ (0,0) nằm ở góc dưới-trái của hình."
  - q: "Vì sao file chỉ có đường viền, không có màu?"
    a: "Máy cắt cần đường bao: mỗi vùng tối của ảnh thành một đường khép kín, lỗ bên trong (như lòng chữ O, A) là một đường riêng. Màu sắc không có ý nghĩa với dao cắt hay tia laser nên không được ghi."
  - q: "Đường cong có được giữ chính xác không?"
    a: "Đường cong được chia thành nhiều đoạn thẳng nhỏ (polyline) bám sát hình đã vẽ. Độ chính xác cuối cùng phụ thuộc chủ yếu vào độ nét và độ phân giải của ảnh gốc."
  - q: "Ảnh màu có chuyển được không?"
    a: "Được. Ảnh được tách thành hai vùng sáng và tối theo ngưỡng; khung xem nhanh cho thấy ngay phần nào sẽ thành nét để bạn chỉnh. Hình sáng trên nền tối thì bật Đảo màu."
  - q: "Ảnh có bị tải lên máy chủ không?"
    a: "Không. Việc tách nét, vẽ đường và ghi file DXF đều chạy trên trình duyệt của bạn."
---

## Cách chuyển ảnh sang DXF

1. Thả ảnh JPG, PNG (logo, chữ, bản vẽ) vào khung phía trên.
2. Kéo **Ngưỡng sáng/tối** cho tới khi khung xem nhanh hiện nét đen liền mạch trên nền trắng sạch. Hình sáng trên nền tối thì bật **Đảo màu**.
3. Tăng **Lọc chấm nhỏ** nếu còn đốm bụi, chỉnh **Độ mượt** cho đường cong.
4. Chọn đặt kích thước theo **chiều rộng** hoặc **chiều cao**, nhập số milimét.
5. Bấm **Tạo DXF**, xem các đường viền ở khung bên phải rồi bấm **Tải DXF**.

## Chuẩn bị ảnh tốt cho máy cắt

- Ảnh tương phản cao: nét đen trên nền trắng là lý tưởng.
- Chụp hoặc scan thẳng, đủ sáng, không bóng đổ hay nếp gấp giấy.
- Ảnh càng lớn, đường viền càng sát hình thật.
- Logo nhiều màu: mọi phần tối hơn ngưỡng gộp thành một hình. Muốn tách riêng từng phần, hãy chuẩn bị mỗi phần một ảnh.

## Lưu ý trước khi cắt

- Kiểm tra lại kích thước trong phần mềm CAD/CAM của bạn trước khi chạy máy.
- File không bù độ rộng đường cắt (kerf) hay bán kính dao — hãy đặt bù trong phần mềm CAM.
- Chi tiết nhỏ hơn đường kính dao hoặc độ rộng tia laser sẽ không cắt được.
- Chữ trong ảnh trở thành đường viền, không còn là chữ chỉnh sửa được.

Có trang riêng cho [JPG sang DXF](/jpg-sang-dxf) và [PNG sang DXF](/png-sang-dxf). Cần vector nhiều màu để thiết kế, in ấn: [Chuyển ảnh sang SVG](/anh-sang-svg). Chữ ký trên giấy cần tách nền: [Tách nền chữ ký](/tach-nen-chu-ky).
