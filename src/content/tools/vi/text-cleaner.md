---
title: "Làm sạch văn bản, xoá khoảng trắng thừa online | FastKit"
description: "Xoá khoảng trắng thừa, dòng trống, ký tự ẩn, sửa dấu cách trước dấu câu và chuẩn hoá Unicode tiếng Việt. Miễn phí, xử lý ngay trên trình duyệt."
h1: "Làm sạch văn bản"
lead: "Dọn văn bản dán từ PDF, Word, web hay tin nhắn: gộp khoảng trắng, bỏ dòng trống, xoá ký tự ẩn và chuẩn hoá chữ có dấu chỉ với vài ô đánh dấu."
faq:
  - q: "Ký tự ẩn (độ rộng 0) là gì?"
    a: "Là các ký tự như zero-width space, BOM hay soft hyphen: không nhìn thấy nhưng vẫn nằm trong văn bản, khiến tìm kiếm, so sánh hoặc đếm ký tự bị sai. Chúng hay xuất hiện khi sao chép từ web, PDF hoặc mạng xã hội."
  - q: "Chuẩn hoá Unicode NFC để làm gì?"
    a: "Một chữ như “ế” có thể được lưu thành một ký tự dựng sẵn hoặc chữ “e” kèm hai dấu tổ hợp. Hai cách trông giống nhau nhưng máy coi là khác nhau. NFC gộp về dạng dựng sẵn để tìm kiếm, sắp xếp và đếm chính xác."
  - q: "Tab có bị xoá không?"
    a: "Một tab đơn lẻ được giữ nguyên. Khi bật “Gộp nhiều khoảng trắng”, chuỗi từ hai khoảng trắng trở lên (dấu cách, tab, khoảng trắng không ngắt) mới được gộp thành một dấu cách."
  - q: "Văn bản có bị gửi lên máy chủ không?"
    a: "Không. Mọi bước làm sạch chạy trên trình duyệt của bạn; trang chỉ ghi nhớ các ô bạn đã chọn, không lưu nội dung."
---

## Cách dùng

1. Dán văn bản vào ô **Văn bản** hoặc mở file .txt.
2. Chọn các bước làm sạch cần dùng. Mặc định đã bật những bước an toàn: gộp khoảng trắng, bỏ khoảng trắng đầu/cuối dòng, gộp dòng trống, xoá ký tự ẩn và chuẩn hoá NFC.
3. Kết quả hiện ngay bên dưới kèm số ký tự, ký tự ẩn và dòng trống đã bớt. Bấm **Sao chép** hoặc **Tải về .txt**.

## Mỗi tuỳ chọn làm gì?

- **Gộp khoảng trắng**: “Xin    chào” → “Xin chào”.
- **Xoá khoảng trắng trước dấu câu**: “Chào bạn , khỏe không ?” → “Chào bạn, khỏe không?”. Cũng bỏ dấu cách ngay sau dấu mở ngoặc.
- **Đổi nháy cong và gạch dài**: hữu ích khi dán từ Word sang mã nguồn, CSV hoặc hệ thống chỉ nhận ký tự ASCII.
- **Gộp dòng trống** giữ lại một dòng trống giữa các đoạn; **Xoá mọi dòng trống** nối các đoạn sát nhau.

## Lưu ý

- Các bước chạy theo thứ tự cố định: ký tự ẩn → chuẩn hoá Unicode → dấu câu → khoảng trắng → dòng trống.
- Đổi nháy cong có thể không phù hợp với văn bản cần trình bày đẹp để in ấn.
- Cần lọc dòng lặp lại? Dùng [Xoá dòng trùng](/xoa-dong-trung). Muốn đếm lại số từ sau khi làm sạch? Dùng [Đếm từ, ký tự](/dem-tu).
