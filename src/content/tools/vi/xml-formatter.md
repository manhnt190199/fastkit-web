---
title: "Định dạng XML online – làm đẹp, kiểm tra lỗi XML | FastKit"
description: "Làm đẹp XML với thụt lề rõ ràng, rút gọn XML, bỏ chú thích và kiểm tra lỗi kèm dòng, cột. Hữu ích với hoá đơn điện tử XML. Miễn phí, chạy trên máy bạn."
h1: "Định dạng và kiểm tra XML"
lead: "Dán XML viết liền một dòng để xem cấu trúc rõ ràng, hoặc rút gọn XML trước khi gửi qua API. Lỗi thẻ được chỉ ra đúng dòng, cột."
faq:
  - q: "Có dùng được cho file XML hoá đơn điện tử không?"
    a: "Có. Bạn có thể mở file .xml hoá đơn để xem các thẻ thông tin người bán, người mua, hàng hoá dễ hơn. Lưu ý công cụ chỉ định dạng, không kiểm tra chữ ký số hay tính hợp lệ theo quy định thuế."
  - q: "File XML của tôi có bị tải lên không?"
    a: "Không. File được đọc và xử lý ngay trên trình duyệt của bạn. XML chỉ được phân tích trong bộ nhớ để kiểm tra, không bao giờ được hiển thị như trang web hay gửi đi đâu."
  - q: "Vì sao công cụ báo “trình duyệt báo XML chưa hợp lệ” dù thẻ đã khớp?"
    a: "Ngoài việc mở/đóng thẻ, XML còn có quy tắc khác như phải escape dấu & thành &amp;, không dùng entity của HTML như &nbsp; nếu chưa khai báo. Trình duyệt kiểm tra đầy đủ các quy tắc này và báo lại."
  - q: "Làm đẹp có thay đổi nội dung không?"
    a: "Công cụ chỉ thêm, bớt khoảng trắng giữa các thẻ và bỏ khoảng trắng thừa ở đầu, cuối đoạn chữ khi làm đẹp. Giá trị thuộc tính, CDATA và chú thích được giữ nguyên."
---

## Cách dùng

1. Dán XML vào ô **XML đầu vào** hoặc bấm **Mở file .xml** (nhận cả .svg, .xsd, .rss…).
2. Chọn **Làm đẹp** (thụt lề 2, 4 dấu cách hoặc Tab) hay **Rút gọn**.
3. Bật **Bỏ chú thích** nếu muốn lược các đoạn `<!-- ... -->`.
4. Xem thông báo hợp lệ hoặc lỗi, rồi **Sao chép** hay **Tải về .xml**.

## Công cụ kiểm tra những gì?

Bước một, công cụ tách XML thành từng thẻ và kiểm tra cấu trúc: thẻ mở có thẻ đóng tương ứng, thẻ đóng đúng tên, chỉ có một phần tử gốc, không có chữ nằm ngoài phần tử gốc, chú thích và CDATA được đóng đầy đủ. Lỗi được báo bằng tiếng Việt kèm dòng, cột.

Bước hai, XML được đưa cho bộ phân tích có sẵn của trình duyệt để kiểm tra theo chuẩn đầy đủ, ví dụ ký tự `&` chưa escape hay thuộc tính thiếu dấu nháy. Thông báo ở bước này là thông báo gốc của trình duyệt.

## Lưu ý

- Khi làm đẹp, khoảng trắng đầu và cuối đoạn chữ trong thẻ bị lược bớt. Nếu tài liệu dựa vào khoảng trắng (ví dụ `xml:space="preserve"`), hãy dùng chế độ **Rút gọn**, vốn giữ nguyên chữ trong thẻ.
- Với file rất lớn, kết quả không tự cập nhật khi gõ; bấm **Xử lý** để chạy.
- Cần làm đẹp JSON? Dùng [Định dạng JSON](/dinh-dang-json). Cần escape ký tự đặc biệt? Dùng [Mã hoá HTML entity](/ma-hoa-html).
