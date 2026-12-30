---
title: "Mã hoá, giải mã HTML entity online | FastKit"
description: "Chuyển ký tự đặc biệt & < > \" ' và chữ có dấu thành HTML entity dạng tên hoặc số, giải mã &amp; &copy; &#272; về chữ thường. Miễn phí, chạy trên máy bạn."
h1: "Mã hoá, giải mã HTML entity"
lead: "Escape ký tự đặc biệt trước khi chèn vào HTML, hoặc đọc lại đoạn văn bản đầy &amp;, &quot;, &#7871; thành chữ bình thường."
faq:
  - q: "Khi nào chỉ cần mã hoá ký tự đặc biệt?"
    a: "Hầu hết trang web hiện nay dùng UTF-8 nên chữ tiếng Việt hiển thị được trực tiếp. Bạn chỉ cần escape & < > \" ' để trình duyệt không hiểu nhầm thành thẻ HTML hoặc làm vỡ thuộc tính."
  - q: "Khi nào nên mã hoá cả chữ có dấu?"
    a: "Khi nội dung phải đi qua hệ thống chỉ nhận ASCII, ví dụ một số template email cũ, file cấu hình hay cơ sở dữ liệu không dùng UTF-8. Khi đó “ế” trở thành &#7871; và vẫn hiển thị đúng trên trình duyệt."
  - q: "Giải mã có hỗ trợ mọi entity không?"
    a: "Công cụ hiểu mọi entity dạng số (&#123; và &#x7B;), toàn bộ entity có tên của HTML 4 và một số tên HTML5 thường gặp như &apos;, &dstrok;. Entity không nhận ra được giữ nguyên và liệt kê bên dưới."
  - q: "Kết quả giải mã có thể chạy mã độc trên trang không?"
    a: "Không. Kết quả chỉ được đặt vào ô văn bản dạng chữ thuần, không bao giờ được chèn vào trang như HTML."
---

## Cách dùng

1. Chọn **Mã hoá** hoặc **Giải mã**.
2. Khi mã hoá, chọn phạm vi: **Chỉ ký tự đặc biệt** hoặc **Thêm mọi ký tự ngoài ASCII**; và dạng entity: tên (`&copy;`), số thập phân (`&#169;`) hay số hex (`&#xA9;`).
3. Dán văn bản vào ô nhập, kết quả hiện ngay. Bấm **Dùng kết quả làm đầu vào** để thử chiều ngược lại.

## HTML entity là gì?

Trong HTML, một số ký tự có ý nghĩa đặc biệt: `<` mở thẻ, `&` mở entity, dấu nháy bao giá trị thuộc tính. Muốn hiển thị chính các ký tự này, ta viết chúng dưới dạng entity như `&lt;`, `&amp;`, `&quot;`. Entity cũng biểu diễn được mọi ký tự Unicode bằng số, ví dụ chữ “Đ” là `&#272;` hoặc `&Dstrok;`.

Ở chế độ **Tên**, công cụ dùng tên nếu ký tự có tên chuẩn và tự chuyển sang dạng số với các ký tự còn lại (phần lớn chữ tiếng Việt có dấu không có tên riêng). Emoji được mã hoá thành một entity duy nhất như `&#x1F600;`.

## Lưu ý

- Dấu nháy đơn được mã hoá thành `&#39;` thay cho `&apos;` để tương thích cả HTML cũ.
- Entity phải có dấu `;` ở cuối mới được giải mã.
- Cần mã hoá ký tự trong đường dẫn? Dùng [Mã hoá URL](/ma-hoa-url). Cần chuỗi Base64? Dùng [Mã hoá Base64](/ma-hoa-base64).
