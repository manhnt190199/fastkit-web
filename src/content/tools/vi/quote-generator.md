---
title: "Tạo báo giá, phiếu thu online, xuất PDF | FastKit"
description: "Lập báo giá, phiếu thu, hoá đơn bán lẻ có chiết khấu, thuế GTGT, số tiền bằng chữ; lưu nháp trên trình duyệt và xuất PDF A4 tiếng Việt miễn phí."
h1: "Tạo báo giá, phiếu thu, hoá đơn bán lẻ"
lead: "Nhập thông tin bên bán, khách hàng và danh sách hàng hoá — công cụ tự tính thành tiền, chiết khấu, thuế GTGT, đọc tổng tiền bằng chữ và xuất file PDF khổ A4 để gửi khách hoặc in."
faq:
  - q: "Phiếu tạo ở đây có thay được hoá đơn VAT không?"
    a: "Không. Đây là báo giá, phiếu thu hoặc hoá đơn bán lẻ dùng nội bộ hay gửi khách tham khảo, không phải hoá đơn điện tử theo Nghị định 123/2020/NĐ-CP. Khi cần xuất hoá đơn, hãy dùng phần mềm hoá đơn điện tử đã đăng ký với cơ quan thuế."
  - q: "Dữ liệu báo giá có bị gửi lên máy chủ không?"
    a: "Không. Mọi tính toán và việc tạo PDF diễn ra trên trình duyệt. Nội dung đang soạn và các bản nháp chỉ được lưu trong bộ nhớ trình duyệt (localStorage) của máy bạn."
  - q: "Vì sao logo không có khi mở lại bản nháp?"
    a: "Logo chỉ được giữ trong trang đang mở, không lưu vào bản nháp. Mỗi lần mở lại, bạn chọn lại file logo PNG hoặc JPEG (tối đa 1 MB)."
  - q: "Tiền được làm tròn thế nào?"
    a: "Thành tiền mỗi dòng (số lượng × đơn giá), tiền chiết khấu và tiền thuế đều được làm tròn tới đồng; tổng cộng là cộng của các số đã làm tròn nên khớp với bảng."
---

## Cách dùng

1. Chọn loại chứng từ: **Báo giá**, **Phiếu thu** hoặc **Hoá đơn bán lẻ**; nhập số chứng từ và ngày lập.
2. Điền thông tin bên bán (có thể thêm logo) và khách hàng.
3. Nhập từng dòng hàng hoá: tên, đơn vị tính, số lượng, đơn giá, chiết khấu %. Số có thể gõ kiểu "1.250.000" hoặc "1,5".
4. Chọn thuế GTGT 0%, 5%, 8%, 10%, mức khác hoặc không ghi thuế; thêm ghi chú, điều khoản.
5. Bấm **Tải PDF (A4)** hoặc **In**. Bấm **Lưu nháp** để dùng lại mẫu cho lần sau.

## Cách tính

- **Thành tiền** = làm tròn(số lượng × đơn giá) − làm tròn(thành tiền × chiết khấu %).
- **Cộng tiền hàng** = tổng thành tiền các dòng.
- **Thuế GTGT** = làm tròn(cộng tiền hàng × thuế suất).
- **Tổng cộng thanh toán** = cộng tiền hàng + thuế GTGT, kèm số tiền bằng chữ.

Ví dụ: 2 bộ bàn giá 1.250.000 đ, chiết khấu 10% → thành tiền 2.250.000 đ; thuế 8% là 180.000 đ; tổng cộng 2.430.000 đ (Hai triệu bốn trăm ba mươi nghìn đồng).

## Lưu ý

- Chứng từ tạo ở đây **không phải hoá đơn điện tử** theo Nghị định 123/2020/NĐ-CP và không có giá trị khấu trừ thuế.
- Thuế suất GTGT phụ thuộc mặt hàng và chính sách từng thời kỳ; hãy kiểm tra mức áp dụng cho hàng hoá của bạn.
- PDF dùng font Nunito đủ dấu tiếng Việt; danh sách dài tự sang trang và lặp lại dòng tiêu đề bảng.
- Khi in, hãy chọn khổ A4. Cần tách thuế từ tổng tiền? Dùng [Tính thuế VAT](/tinh-thue-vat). Cần đọc số thành chữ riêng? Dùng [Đọc số thành chữ](/doc-so-thanh-chu).
