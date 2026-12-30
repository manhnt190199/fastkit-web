---
title: "Chuyển PNG sang ICO, giữ nền trong suốt | FastKit"
description: "Đổi logo, ảnh PNG thành file .ico nhiều cỡ cho shortcut, thư mục Windows, giữ nguyên vùng trong suốt. Xem trước trên nền sáng, tối. Không tải ảnh lên."
h1: "Chuyển PNG sang ICO"
lead: "PNG có nền trong suốt là nguồn tốt nhất để làm icon: viền logo mượt, đặt lên màn hình nền màu gì cũng đẹp. Công cụ đóng gói PNG thành file .ico đủ cỡ 16 đến 256 px, vùng trong suốt giữ nguyên."
faq:
  - q: "Nền trong suốt của PNG có còn trong file ICO?"
    a: "Còn. Mỗi cỡ trong ICO lưu đủ kênh alpha 8 bit (bitmap 32 bit hoặc PNG), nên vùng trong suốt và viền mờ dần quanh logo hiển thị đúng trên màn hình nền, thanh tác vụ sáng hay tối."
  - q: "Logo PNG hình chữ nhật thì làm sao?"
    a: "Chọn Giữ nguyên: logo được đặt trọn vào ô vuông, hai bên thêm vùng trong suốt. Nếu chọn Cắt vuông, phần hai bên logo sẽ bị cắt mất."
  - q: "Icon 16 px nhìn bị nhoè, phải làm sao?"
    a: "Ở 16 px chỉ có 256 điểm ảnh nên nét mảnh và chữ nhỏ trong logo gần như biến mất. Giảm Khoảng đệm về 0 để logo to nhất có thể, hoặc dùng một phiên bản logo đơn giản hơn (chỉ biểu tượng, bỏ chữ) cho icon."
  - q: "PNG có nền trắng thì sao?"
    a: "Nền trắng là điểm ảnh thật nên vẫn giữ nguyên. Với logo nét đậm, có thể tách nền trước bằng công cụ Tách nền chữ ký, con dấu, hoặc chọn màu nền và bo góc để biến nền thành một ô vuông bo tròn có chủ ý."
---

## Cách chuyển PNG sang ICO

1. Thả file PNG vào khung phía trên. Có thể thả nhiều file, mỗi file thành một .ico riêng.
2. Với logo không vuông, giữ chế độ **Giữ nguyên, thêm nền trong suốt**.
3. Để **Nền** là *Trong suốt* nếu muốn icon chỉ có hình logo.
4. Xem dải xem trước trên **nền tối**: logo màu đen hoặc xám đậm có thể gần như biến mất trên thanh tác vụ chế độ tối. Khi đó hãy chọn màu nền sáng và bo góc.
5. Bấm **Tạo icon** và tải file .ico.

## Vì sao PNG là nguồn tốt cho icon

- **Kênh alpha đầy đủ:** viền logo chuyển dần từ đặc sang trong suốt, nên icon không có răng cưa hay viền trắng khi đặt lên hình nền.
- **Nén không mất dữ liệu:** không có các khối nhiễu quanh nét như ảnh JPG, chi tiết nhỏ ở cỡ 16–32 px sạch hơn.
- **Xuất trực tiếp từ phần mềm thiết kế:** Figma, Photoshop, Illustrator, Canva đều xuất PNG nền trong suốt. Nên xuất ở 512 hoặc 1024 px để có ICNS cho Mac luôn.

## Kiểm tra trước khi dùng

Một logo đẹp ở 512 px chưa chắc đọc được ở 16 px. Nhìn hàng xem trước kích thước thật: nếu ở 16 và 24 px chỉ còn một vệt mờ, hãy dùng phần biểu tượng thay cho cả logo có chữ, hoặc tăng độ tương phản giữa hình và nền.

Muốn icon cho website thay vì Windows? Dùng [Tạo favicon](/tao-favicon). Ảnh của bạn là JPG? Xem [JPG sang ICO](/jpg-sang-ico). Tuỳ chọn đầy đủ và cách gán icon: [Chuyển ảnh sang ICO](/anh-sang-ico).
