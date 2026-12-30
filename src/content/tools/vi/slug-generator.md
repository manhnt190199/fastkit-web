---
title: "Tạo slug URL từ tiêu đề tiếng Việt | FastKit"
description: "Tạo slug URL thân thiện SEO từ tiêu đề tiếng Việt: bỏ dấu, chữ thường, gạch ngang hoặc gạch dưới, cắt độ dài không cắt giữa từ, xử lý nhiều dòng."
h1: "Tạo slug URL từ tiêu đề"
lead: "Biến “Hướng dẫn nấu phở bò Hà Nội” thành huong-dan-nau-pho-bo-ha-noi chỉ trong một bước. Hỗ trợ nhiều tiêu đề cùng lúc, bỏ từ dừng và giới hạn độ dài."
faq:
  - q: "Slug là gì?"
    a: "Slug là phần cuối của đường dẫn mô tả nội dung trang, ví dụ /huong-dan-nau-pho. Slug ngắn, không dấu, dùng gạch ngang giúp người đọc và công cụ tìm kiếm hiểu trang nói về gì."
  - q: "Nên dùng gạch ngang hay gạch dưới?"
    a: "Với URL, gạch ngang (-) được khuyến nghị vì công cụ tìm kiếm coi đó là dấu ngăn cách từ. Gạch dưới (_) phù hợp hơn cho tên biến, tên file hoặc khoá trong cơ sở dữ liệu."
  - q: "Bỏ từ dừng có tác dụng gì?"
    a: "Các từ như “và”, “của”, “các”, “những”, “the”, “of” ít mang nghĩa; bỏ chúng giúp slug ngắn gọn hơn. Công cụ so khớp trên từ còn dấu nên không xoá nhầm “cá” khi bỏ “các”."
  - q: "Giới hạn độ dài có cắt mất nửa từ không?"
    a: "Không. Công cụ cắt tại dấu nối gần nhất trước giới hạn. Chỉ khi từ đầu tiên đã dài hơn giới hạn thì mới buộc phải cắt giữa từ."
---

## Cách dùng

1. Dán một hoặc nhiều tiêu đề vào ô, **mỗi dòng một tiêu đề**.
2. Chọn dấu nối (gạch ngang hoặc gạch dưới), độ dài tối đa (0 là không giới hạn) và có bỏ từ dừng hay không.
3. Slug hiện ngay khi gõ, mỗi dòng một slug. Bấm **Sao chép** hoặc **Tải .txt**.

Toàn bộ xử lý chạy trên trình duyệt; danh sách tiêu đề của bạn không được gửi đi đâu.

## Công cụ làm gì với tiêu đề của bạn

- Bỏ dấu tiếng Việt, đổi đ thành d, chuyển tất cả sang chữ thường.
- Thay mọi ký tự không phải chữ cái hoặc chữ số (dấu câu, ký hiệu, emoji, khoảng trắng) bằng một dấu nối duy nhất; không để dấu nối ở đầu hoặc cuối.
- Hiểu cả văn bản Unicode dựng sẵn lẫn tổ hợp.

## Mẹo đặt slug tốt cho SEO

- Giữ slug ngắn, khoảng 3–6 từ chứa từ khoá chính; độ dài 50–60 ký tự là đủ cho hầu hết bài viết.
- Không nên đưa ngày tháng hay số thứ tự vào slug nếu bài viết sẽ còn được cập nhật.
- Khi đã công bố, hạn chế đổi slug; nếu bắt buộc phải đổi, hãy đặt chuyển hướng 301 từ đường dẫn cũ.
- Cần mã hoá ký tự đặc biệt trong tham số đường dẫn? Dùng [Mã hoá URL](/ma-hoa-url). Chỉ cần văn bản không dấu? Dùng [Bỏ dấu tiếng Việt](/bo-dau-tieng-viet).
