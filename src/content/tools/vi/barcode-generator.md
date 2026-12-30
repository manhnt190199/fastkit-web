---
title: "Tạo mã vạch EAN-13, Code 128 online | FastKit"
description: "Tạo mã vạch EAN-13, EAN-8, UPC-A, Code 128, Code 39; tự tính và kiểm tra số kiểm tra; chỉnh độ rộng, chiều cao; tải SVG hoặc PNG miễn phí."
h1: "Tạo mã vạch (barcode)"
lead: "Nhập mã số, chọn chuẩn mã vạch và tải ảnh về để in nhãn sản phẩm, tem kho, thẻ thư viện. Công cụ tự tính số kiểm tra EAN/UPC và báo lỗi nếu số cuối không đúng."
faq:
  - q: "Mã vạch sản phẩm 893 lấy ở đâu?"
    a: "893 là tiền tố GS1 dành cho Việt Nam. Mã số EAN dùng trên hàng bán lẻ phải do GS1 Việt Nam cấp cho doanh nghiệp; công cụ này chỉ vẽ mã vạch từ mã số bạn đã có."
  - q: "Nên chọn Code 128 hay Code 39?"
    a: "Code 128 nhận cả chữ thường, số và ký hiệu, mã ngắn gọn hơn; dãy số dài được nén 2 chữ số/ký hiệu. Code 39 chỉ nhận chữ in hoa, số và vài ký hiệu nhưng được nhiều máy quét cũ hỗ trợ."
  - q: "Vì sao báo sai số kiểm tra?"
    a: "Chữ số cuối của EAN-13, EAN-8, UPC-A được tính từ các chữ số trước. Nếu nhập đủ 13 số mà số cuối không khớp, mã có thể gõ nhầm. Nhập 12 số để công cụ tự thêm số đúng."
  - q: "Tải SVG hay PNG?"
    a: "SVG là hình vector, phóng to không vỡ — tốt nhất cho in ấn và phần mềm thiết kế. PNG tiện dùng ngay trong Word, Excel hoặc phần mềm in tem."
---

## Cách dùng

1. Chọn chuẩn: **EAN-13**, **EAN-8**, **UPC-A**, **Code 128** hoặc **Code 39**.
2. Nhập dữ liệu. Với EAN/UPC, nhập thiếu một chữ số cuối để công cụ tự tính số kiểm tra.
3. Chỉnh độ rộng vạch mảnh nhất, chiều cao, bật/tắt dòng chữ bên dưới.
4. Bấm **Tải PNG** hoặc **Tải SVG**.

## Số kiểm tra được tính thế nào?

**EAN-13, EAN-8, UPC-A**: tính từ phải sang trái (không gồm số kiểm tra), chữ số ở vị trí lẻ nhân 3, vị trí chẵn nhân 1, cộng lại thành S. Số kiểm tra = (10 − S mod 10) mod 10. Ví dụ 400638133393: S = 89 → số kiểm tra 1 → **4006381333931**.

**Code 128**: tổng = giá trị ký tự Start + Σ (giá trị ký tự × vị trí); số kiểm tra = tổng mod 103. Công cụ tự dùng bộ B cho chữ và bộ C (2 chữ số mỗi ký hiệu) cho dãy số dài.

**Code 39**: có thể thêm ký tự kiểm tra mod 43 (tổng giá trị các ký tự chia lấy dư cho 43); mã luôn bắt đầu và kết thúc bằng dấu `*`.

## Lưu ý

- Giữ vùng trống hai bên mã vạch (công cụ đã chừa sẵn) và in đủ tương phản: vạch đen trên nền trắng.
- In thử và quét kiểm tra bằng máy quét thật trước khi in hàng loạt; vạch quá mảnh có thể không đọc được trên máy in nhiệt.
- Cần mã QR cho link hay Wi-Fi? Dùng [Tạo mã QR](/tao-ma-qr).
