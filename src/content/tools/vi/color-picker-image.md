---
title: "Lấy mã màu từ ảnh: HEX, RGB, HSL | FastKit"
description: "Bấm vào ảnh để lấy mã màu chính xác từng điểm ảnh với kính lúp, sao chép HEX, RGB, HSL và trích bảng màu chủ đạo 5–12 màu. Không tải ảnh lên."
h1: "Lấy mã màu từ ảnh"
lead: "Tìm đúng mã màu của logo, ảnh sản phẩm hay bức ảnh bạn thích. Kính lúp phóng to giúp chọn chính xác từng điểm ảnh; bảng màu chủ đạo được tạo tự động."
faq:
  - q: "Mã màu lấy ra có chính xác không?"
    a: "Màu được đọc từ đúng điểm ảnh trong ảnh gốc, không phải bản thu nhỏ. Lưu ý ảnh JPG có nén nên các điểm cạnh nhau có thể lệch vài đơn vị."
  - q: "Bảng màu chủ đạo được tính thế nào?"
    a: "Công cụ lấy mẫu ảnh thu nhỏ rồi chia các màu thành nhóm theo thuật toán median cut (cắt hộp màu), mỗi nhóm cho một màu trung bình và tỉ lệ phần trăm ảnh."
  - q: "Dùng trên điện thoại được không?"
    a: "Được. Chạm và rê ngón tay để xem kính lúp, nhấc tay ra để lấy màu."
  - q: "Có xuất bảng màu ra file được không?"
    a: "Sao chép dạng danh sách HEX, biến CSS hoặc JSON, hoặc tải ảnh PNG các ô màu có ghi mã."
---

## Cách dùng

1. Chọn ảnh cần lấy màu.
2. Di chuột (hoặc rê ngón tay) trên ảnh, kính lúp hiện vùng điểm ảnh xung quanh.
3. Bấm để lấy màu. Mã **HEX**, **RGB**, **HSL** hiện bên cạnh kèm nút sao chép.
4. Các màu vừa lấy được lưu trong danh sách để chép lại nhanh.
5. Kéo xuống **Bảng màu chủ đạo**, chọn 5, 8 hoặc 12 màu và xuất ra CSS, JSON hoặc ảnh PNG.

Dùng bàn phím: Tab tới ảnh, phím mũi tên để di chuyển con trỏ (giữ Shift để đi nhanh), Enter để lấy màu.

## HEX, RGB và HSL khác nhau ra sao?

- **HEX** (#C2410C) phổ biến nhất trong thiết kế web và phần mềm đồ hoạ.
- **RGB** cho biết lượng đỏ, xanh lá, xanh dương (0–255).
- **HSL** mô tả sắc độ, độ bão hoà, độ sáng — tiện khi muốn tạo màu đậm/nhạt hơn cùng tông.

## Lưu ý

- Màu hiển thị trên các màn hình khác nhau có thể hơi khác dù cùng mã.
- Ảnh không được gửi đi đâu; mọi phép tính chạy trong trình duyệt.
- Cần chỉnh lại màu cho ảnh? Dùng [Chỉnh màu ảnh](/chinh-mau-anh).
