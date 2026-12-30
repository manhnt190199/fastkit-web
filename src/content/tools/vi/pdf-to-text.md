---
title: "PDF sang văn bản (TXT) online miễn phí | FastKit"
description: "Lấy chữ từ file PDF, giữ xuống dòng, xem từng trang, sao chép hoặc tải file .txt. Tự nhận biết PDF scan không có lớp chữ. Xử lý trên trình duyệt."
h1: "Chuyển PDF sang văn bản"
lead: "Cần lấy nội dung trong PDF để chỉnh sửa, trích dẫn hay đếm chữ? Công cụ lấy toàn bộ chữ trong file, giữ xuống dòng theo từng dòng của trang."
faq:
  - q: "Tại sao file PDF của tôi không lấy được chữ?"
    a: "Có thể đó là PDF scan hoặc ảnh chụp: chữ chỉ là hình ảnh, không có lớp chữ thật. Công cụ không có tính năng nhận dạng chữ (OCR), nên bạn cần phần mềm OCR riêng cho loại file này."
  - q: "Chữ tiếng Việt có bị lỗi font không?"
    a: "Với đa số PDF tạo từ Word, trình duyệt hay phần mềm văn phòng, chữ tiếng Việt lấy ra đúng dấu. Một số file dùng font mã hoá kiểu cũ có thể ra ký tự lạ; khi đó hãy thử công cụ chuyển TCVN3, VNI sang Unicode của FastKit."
  - q: "Bảng biểu có giữ được định dạng không?"
    a: "Không. Kết quả là văn bản thuần; nội dung bảng được lấy theo thứ tự lưu trong file và có thể cần sắp xếp lại."
  - q: "Nội dung file có bị gửi đi đâu không?"
    a: "Không. Chữ được đọc ngay trong trình duyệt của bạn."
---

## Cách dùng

1. Chọn hoặc kéo thả file PDF vào khung phía trên. Công cụ tự lấy chữ từng trang, có thanh tiến trình.
2. Chọn **Hiển thị**: tất cả trang hoặc một trang cụ thể.
3. Khi xem tất cả, bật/tắt dòng phân cách “--- Trang n ---” giữa các trang.
4. Bấm **Sao chép** để dán vào Word, Google Docs, hoặc **Tải file .txt**.

## Công cụ lấy chữ như thế nào?

PDF không lưu chữ thành từng đoạn như Word mà lưu từng mẩu chữ kèm toạ độ trên trang. Công cụ đọc các mẩu chữ theo thứ tự trong file, ghép những mẩu cùng hàng thành một dòng, xuống dòng khi vị trí dọc thay đổi và thêm dòng trống khi khoảng cách giữa hai dòng lớn (thường là sang đoạn mới).

Nếu một số trang không có chữ nào, công cụ sẽ liệt kê các trang đó — thường là trang scan hoặc trang chỉ có hình.

## Lưu ý

- Không có OCR: PDF scan, ảnh chụp tài liệu sẽ không cho ra chữ.
- Văn bản nhiều cột, bảng biểu, chú thích có thể ra sai thứ tự so với khi đọc bằng mắt.
- Cần ảnh của từng trang thay vì chữ? Dùng [PDF sang ảnh](/pdf-sang-anh). Muốn đếm số chữ của nội dung vừa lấy, dán vào [Đếm từ](/dem-tu).
