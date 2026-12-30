---
title: "So sánh văn bản online, tìm điểm khác nhau | FastKit"
description: "So sánh hai đoạn văn bản, tô màu dòng thêm, xoá, sửa tới từng từ. Xem song song hoặc gộp, bỏ qua hoa thường, khoảng trắng. Miễn phí, chạy trên máy."
h1: "So sánh văn bản online"
lead: "Dán hai phiên bản của một văn bản để thấy ngay dòng nào được thêm, bị xoá hay bị sửa, tô rõ tới từng từ. Nội dung không rời khỏi trình duyệt của bạn."
faq:
  - q: "Công cụ so sánh theo dòng hay theo từ?"
    a: "Cả hai. Trước tiên công cụ tìm các dòng được thêm, bị xoá hoặc bị sửa. Với dòng bị sửa, nó so tiếp từng từ để tô đúng phần thay đổi: phần bị xoá có gạch ngang trên nền đỏ, phần thêm có gạch chân trên nền xanh."
  - q: "Người không phân biệt được màu có dùng được không?"
    a: "Được. Dòng xoá luôn có ký hiệu “−”, dòng thêm có ký hiệu “+”, chữ thay đổi có gạch ngang hoặc gạch chân, nên không cần dựa vào màu sắc."
  - q: "So sánh được văn bản dài tới đâu?"
    a: "Tối đa 20.000 dòng mỗi bên. Văn bản lớn được so sánh trong luồng chạy nền (Web Worker) khi bạn bấm “So sánh”, nên trang không bị treo. Nếu hai bản khác nhau quá nhiều, một số đoạn được so gần đúng và công cụ sẽ báo cho bạn biết."
  - q: "Hai văn bản có bị tải lên máy chủ không?"
    a: "Không. Toàn bộ thuật toán so sánh chạy trong trình duyệt. Văn bản không được gửi đi và không được lưu, kể cả khi bạn mở file .txt."
  - q: "Có bỏ qua khác biệt về dấu cách hay chữ hoa được không?"
    a: "Có. Bật “Bỏ qua khác biệt khoảng trắng” để không tính dấu cách thừa, thụt đầu dòng; bật “Bỏ qua khác biệt hoa/thường” để “Hà Nội” và “HÀ NỘI” được xem là giống nhau."
---

## Cách dùng

1. Dán bản cũ vào ô **Văn bản gốc** và bản mới vào ô **Văn bản mới** (hoặc mở file .txt cho từng ô).
2. Kết quả hiện ngay bên dưới: số dòng thêm, xoá, sửa và số dòng giống nhau.
3. Chọn cách hiển thị **Song song** (hai cột, trên điện thoại tự xếp thành một cột) hoặc **Gộp** (một cột, dòng cũ ngay trên dòng mới).
4. Dùng nút **Đổi chỗ hai văn bản** nếu dán nhầm thứ tự.
5. Bấm **Sao chép kết quả** hoặc **Tải về .txt** để lưu bản so sánh dạng “− dòng cũ / + dòng mới”.

## Đọc kết quả thế nào?

- **Nền xanh, dấu +**: dòng hoặc từ chỉ có ở văn bản mới.
- **Nền đỏ, dấu −**: dòng hoặc từ chỉ có ở văn bản gốc.
- **Dòng sửa**: hiện cả hai phiên bản, phần chữ thay đổi được đánh dấu riêng.
- Đoạn dài giống hệt nhau được thu gọn, chỉ giữ vài dòng xung quanh chỗ thay đổi; bấm “Hiện … dòng giống nhau” để mở ra.

## Khi nào cần so sánh văn bản?

- Kiểm tra hợp đồng, công văn sau khi đối tác chỉnh sửa mà không bật theo dõi thay đổi.
- Đối chiếu hai bản dịch, hai phiên bản bài viết, hai file cấu hình hoặc đoạn mã.
- Tìm dòng bị thiếu giữa hai danh sách (nên lọc trùng trước bằng [Xoá dòng trùng](/xoa-dong-trung)).
- Với dữ liệu JSON, hãy [định dạng JSON](/dinh-dang-json) cả hai bản cùng một kiểu thụt lề rồi mới so sánh để kết quả gọn hơn.

## Lưu ý

Công cụ so sánh văn bản thuần, không đọc được định dạng chữ đậm, màu chữ hay bảng trong file Word. Hãy sao chép phần chữ từ tài liệu rồi dán vào để so sánh.
