---
title: "Mã hoá, giải mã URL online (percent-encoding) | FastKit"
description: "Mã hoá URL bằng encodeURIComponent hoặc encodeURI, giải mã chuỗi %XX và báo lỗi chỗ hỏng. Phân tích URL thành từng phần, bảng tham số. Miễn phí."
h1: "Mã hoá, giải mã URL"
lead: "Chuyển dấu cách, tiếng Việt và ký tự đặc biệt thành dạng %XX an toàn trong đường dẫn, hoặc giải mã ngược lại. Kèm bảng phân tích URL và tham số truy vấn."
faq:
  - q: "Nên chọn “Mã hoá thành phần” hay “Mã hoá toàn URL”?"
    a: "Mã hoá thành phần (encodeURIComponent) mã hoá cả / ? & = #, dùng cho từng giá trị tham số như từ khoá tìm kiếm. Mã hoá toàn URL (encodeURI) giữ nguyên các ký tự cấu trúc, dùng khi bạn có cả một đường dẫn chứa dấu cách hoặc tiếng Việt."
  - q: "Vì sao dấu + không biến thành dấu cách khi giải mã?"
    a: "Theo chuẩn URL, + là ký tự bình thường; chỉ dữ liệu form (application/x-www-form-urlencoded) mới dùng + thay dấu cách. Hãy bật “Coi dấu + là dấu cách” khi giải mã dữ liệu form hoặc chuỗi truy vấn từ form tìm kiếm."
  - q: "Công cụ báo lỗi giải mã khi nào?"
    a: "Khi có dấu % không theo sau bởi 2 chữ số hex (ví dụ “100%” hoặc “%2”), hoặc khi chuỗi %XX không tạo thành ký tự UTF-8 hợp lệ. Thông báo cho biết đoạn hỏng và vị trí để bạn sửa."
  - q: "Phần phân tích URL có mở đường dẫn không?"
    a: "Không. URL chỉ được tách thành giao thức, tên miền, cổng, đường dẫn, chuỗi truy vấn, neo và hiển thị dạng chữ. Không có liên kết nào được tạo, không có yêu cầu mạng nào được gửi tới địa chỉ đó."
---

## Cách dùng

1. Chọn chế độ **Mã hoá thành phần**, **Mã hoá toàn URL** hoặc **Giải mã**.
2. Dán văn bản hoặc URL vào ô nhập. Kết quả hiện ngay trong ô **Kết quả**.
3. Khi giải mã dữ liệu form, bật **Coi dấu + là dấu cách**.
4. Kéo xuống mục **Phân tích URL** để xem từng phần của URL ở dòng đầu tiên và bảng tham số truy vấn đã giải mã; mỗi giá trị có nút sao chép riêng.

## Ví dụ nhanh

| Đầu vào | Chế độ | Kết quả |
| --- | --- | --- |
| `cà phê & bánh mì` | Thành phần | `c%C3%A0%20ph%C3%AA%20%26%20b%C3%A1nh%20m%C3%AC` |
| `https://example.com/tìm kiếm?q=a b` | Toàn URL | `https://example.com/t%C3%ACm%20ki%E1%BA%BFm?q=a%20b` |
| `Vi%E1%BB%87t%20Nam` | Giải mã | `Việt Nam` |

## Khi nào cần mã hoá URL?

- Ghép từ khoá tiếng Việt vào đường dẫn tìm kiếm, link chia sẻ, tham số theo dõi chiến dịch.
- Đọc lại đường dẫn dài toàn ký tự %XX trong log máy chủ, báo cáo phân tích.
- Kiểm tra tham số truy vấn của một link: có bao nhiêu tham số, giá trị thật là gì.

## Lưu ý

- Tên miền tiếng Việt (IDN) được trình duyệt chuyển sang dạng punycode `xn--…` trong phần phân tích; đó là dạng chuẩn để hệ thống DNS hiểu.
- Muốn tạo đường dẫn thân thiện không dấu từ tiêu đề bài viết, dùng [Tạo slug URL](/tao-slug). Cần nhúng dữ liệu nhị phân vào URL, xem [Mã hoá Base64](/ma-hoa-base64) với tuỳ chọn URL-safe.
