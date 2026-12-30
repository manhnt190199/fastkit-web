---
title: "Kiểm tra regex online – test biểu thức chính quy | FastKit"
description: "Thử biểu thức chính quy (regex) JavaScript — tô sáng kết quả khớp, xem vị trí, nhóm, nhóm có tên, xem trước thay thế $1. Chạy an toàn, không treo trang."
h1: "Kiểm tra biểu thức chính quy (regex)"
lead: "Nhập regex và văn bản thử để thấy ngay các đoạn khớp, vị trí và giá trị từng nhóm. Có xem trước thay thế và bảng tra nhanh cú pháp."
faq:
  - q: "Công cụ dùng cú pháp regex nào?"
    a: "Cú pháp RegExp của JavaScript trong trình duyệt bạn đang dùng, gồm nhóm có tên, nhìn trước, nhìn sau và \\p{L} khi bật cờ u. Kết quả giống hệt khi chạy trong code JavaScript."
  - q: "Vì sao regex bị dừng sau vài giây?"
    a: "Một số biểu thức như (a+)+$ có thể chạy gần như vô tận với văn bản nhất định (backtracking thảm hoạ). Công cụ chạy regex trong Web Worker riêng và dừng sau 3 giây để trang không bị treo. Hãy viết biểu thức cụ thể hơn."
  - q: "Làm sao khớp chữ tiếng Việt có dấu?"
    a: "\\w chỉ hiểu chữ không dấu. Hãy bật cờ u và dùng \\p{L} để khớp mọi chữ cái, ví dụ [\\p{L}\\s]+ để lấy họ tên có dấu."
  - q: "Dữ liệu thử có bị gửi đi không?"
    a: "Không. Regex và văn bản được xử lý ngay trên trình duyệt của bạn, không gửi lên máy chủ."
---

## Cách dùng

1. Nhập biểu thức vào ô **Biểu thức chính quy**, không cần dấu `/` hai đầu.
2. Chọn các **Cờ**: g (tìm tất cả), i (không phân biệt hoa thường), m (^ $ theo từng dòng), s (dấu . khớp cả xuống dòng), u (Unicode), y (dính), d (vị trí nhóm).
3. Dán **Văn bản thử**. Các đoạn khớp được tô sáng, kèm số lượng và bảng liệt kê vị trí, chuỗi khớp, giá trị từng nhóm.
4. Bật **Xem trước thay thế**, nhập chuỗi thay thế dùng `$1`, `$<ten>`, `$&` để xem kết quả, rồi sao chép hoặc tải về.

## Một vài mẫu hay dùng

- Ngày dạng dd/mm/yyyy: `(\d{2})/(\d{2})/(\d{4})`, thay bằng `$3-$2-$1` để đổi sang yyyy-mm-dd.
- Số điện thoại di động: `0[35789]\d{8}`.
- Khoảng trắng thừa: ` {2,}`.

## Lưu ý

- Danh sách chỉ hiển thị 200 kết quả đầu; tô sáng giới hạn ở 100.000 ký tự đầu, số đếm vẫn đầy đủ.
- Không bật cờ g thì chỉ lấy kết quả khớp đầu tiên.
- Chỉ cần tìm và thay thế trong văn bản dài? Dùng [Tìm và thay thế](/tim-va-thay-the).
