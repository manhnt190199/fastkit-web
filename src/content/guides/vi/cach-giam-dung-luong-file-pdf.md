---
title: "Cách giảm dung lượng file PDF để gửi, nộp hồ sơ"
description: "Giảm dung lượng PDF đúng cách: chọn chế độ nén giữ chữ hay dạng scan, mức nén phù hợp, và làm gì khi file nén xong vẫn không nhỏ đi."
h1: "Cách giảm dung lượng file PDF mà vẫn đọc rõ"
lead: "Cho người bị cổng nộp hồ sơ hay email từ chối vì file PDF quá nặng. Bạn sẽ biết vì sao file nặng, chọn cách nén nào cho từng loại PDF, và còn cách nào khi nén không đủ."
tools: [compress-pdf, split-pdf, pdf-to-image]
published: "2026-12-11"
updated: "2026-12-11"
faq:
  - q: "Nén PDF có làm mất chữ không?"
    a: "Với chế độ Nén ảnh bên trong (giữ chữ) thì không: chữ, liên kết và bookmark giữ nguyên, chỉ các ảnh trong file được nén lại. Chế độ Nén mạnh dạng scan biến mỗi trang thành ảnh nên chữ không còn bôi đen hay tìm kiếm được."
  - q: "Làm sao nén PDF xuống dưới 1 MB hoặc 2 MB?"
    a: "Công cụ không cho nhập dung lượng mục tiêu, nên bạn thử dần: bắt đầu với mức Vừa, chưa đạt thì chọn Mạnh, vẫn chưa đạt thì chuyển sang chế độ scan. Nếu vẫn quá nặng, bỏ bớt trang không bắt buộc hoặc chia file thành nhiều phần."
  - q: "Vì sao file của tôi nén chỉ giảm 1–2% hoặc báo lớn hơn bản gốc?"
    a: "PDF chủ yếu là chữ, hoặc đã được tối ưu sẵn, gần như không còn gì để nén. Khi file nén không nhỏ hơn, công cụ sẽ báo và khuyên bạn giữ file gốc. Lúc đó hãy thử chế độ scan hoặc bỏ bớt trang."
  - q: "Nén nhiều lần liên tiếp có giúp file nhỏ hơn nữa không?"
    a: "Thường không đáng kể mà ảnh còn xấu đi sau mỗi lần nén lại. Tốt hơn là quay về file gốc và chọn mức nén mạnh hơn hoặc đổi sang chế độ scan."
---

## Vì sao file PDF lại nặng?

Hai file PDF cùng 10 trang có thể chênh nhau hàng chục lần về dung lượng. Lý do gần như luôn nằm ở hình ảnh bên trong:

- **PDF scan hoặc chụp bằng điện thoại**: mỗi trang là một tấm ảnh, thường độ phân giải rất cao. Đây là loại nặng nhất và cũng nén hiệu quả nhất.
- **Báo cáo, slide xuất ra PDF có nhiều ảnh**: ảnh chụp chèn nguyên gốc từ máy ảnh có thể lớn hơn nhiều so với kích thước hiển thị trên trang.
- **PDF toàn chữ** (xuất từ Word, hoá đơn điện tử): thường đã nhẹ, chủ yếu là font nhúng. Loại này nén gần như không giảm.

Biết file của mình thuộc loại nào giúp bạn chọn đúng cách ngay từ lần đầu.

## Cách nén PDF trên FastKit

1. Mở [Nén PDF](/nen-pdf), bấm **Chọn file** hoặc kéo thả file vào khung. Thanh thông tin hiện tên file, dung lượng và số trang.
2. Ở mục **Cách nén**, chọn **Nén ảnh bên trong (giữ chữ)** hoặc **Nén mạnh dạng scan**.
3. Ở mục **Mức nén**, chọn **Nhẹ · đẹp nhất**, **Vừa · khuyên dùng** hoặc **Mạnh · nhỏ nhất**. Mặc định là giữ chữ, mức Vừa.
4. Bấm **Nén PDF**. Với file nhiều trang, bạn có thể bấm **Huỷ** nếu thấy chạy quá lâu.
5. So sánh hai ô **Bản gốc** và **Sau khi nén**. Nếu đạt yêu cầu, bấm **Tải về**; nếu chưa, bấm **Làm lại**, chọn lại file gốc và thử lựa chọn khác.

File kết quả có thêm đuôi "-da-nen" nên không ghi đè lên file gốc. Hãy giữ lại file gốc, nhất là khi dùng chế độ scan.

## Chọn chế độ và mức nén thế nào?

**Nén ảnh bên trong (giữ chữ)** tìm các ảnh trong PDF, thu nhỏ những ảnh có độ phân giải cao hơn mức cần thiết rồi lưu lại với chất lượng thấp hơn. Chữ, liên kết, bookmark không bị đụng tới. Một ảnh chỉ được thay khi bản mới thực sự nhẹ hơn.

**Nén mạnh dạng scan** vẽ lại mỗi trang thành một ảnh JPEG rồi ghép thành PDF mới. Cách này giảm mạnh với file scan, nhưng chữ không còn bôi đen, sao chép hay tìm kiếm được; liên kết và ô điền biểu mẫu cũng mất.

| Loại file / nhu cầu | Cách nén | Mức nén gợi ý |
|---|---|---|
| Báo cáo, luận văn có ảnh minh hoạ, cần giữ chữ | Nén ảnh bên trong | Vừa |
| Tài liệu sẽ in ra giấy | Nén ảnh bên trong | Nhẹ |
| Giấy tờ scan, ảnh chụp CCCD, bằng cấp để nộp online | Nén mạnh dạng scan | Vừa |
| Cổng nộp hồ sơ giới hạn rất chặt, chỉ cần đọc trên màn hình | Nén mạnh dạng scan | Mạnh |
| Hợp đồng, văn bản cần người nhận sao chép chữ | Nén ảnh bên trong | Vừa hoặc Mạnh |

Để dễ hình dung: ở chế độ giữ chữ, ảnh được giới hạn khoảng 200, 150 và 100 điểm ảnh mỗi inch tương ứng với Nhẹ, Vừa, Mạnh. Ở chế độ scan, mỗi trang được vẽ lại ở khoảng 150, 120 và 96 điểm ảnh mỗi inch. Mức 120–150 vẫn đọc rõ chữ cỡ thường trên màn hình; mức thấp nhất hợp với tài liệu chỉ cần xem lướt.

Sau khi nén ở chế độ scan, hãy mở file và phóng to những chỗ có chữ nhỏ, con dấu, chữ ký để chắc chúng còn đọc được trước khi nộp.

## Nén PDF trên điện thoại

Công cụ chạy trong trình duyệt điện thoại như trên máy tính. Vài lưu ý:

- Chế độ scan xử lý lần lượt từng trang ngay trên máy, nên file vài chục trang có thể mất một lúc. Giữ màn hình mở trong lúc chạy.
- Nếu trình duyệt báo không đủ bộ nhớ, hãy đóng bớt tab khác, hoặc tách file làm hai phần, nén từng phần rồi ghép lại.
- Nếu bạn chụp giấy tờ bằng điện thoại để làm PDF, nén ngay từ khâu ảnh sẽ hiệu quả hơn. Xem [cách chụp giấy tờ thành PDF bằng điện thoại](/huong-dan/cach-chup-giay-to-thanh-pdf-bang-dien-thoai) và [cách nén ảnh dưới 1 MB để nộp hồ sơ](/huong-dan/cach-nen-anh-duoi-1mb-nop-ho-so).

## Khi nén vẫn chưa đủ nhỏ

### Bỏ bớt trang không cần nộp

Nhiều file nặng vì có trang bìa scan màu, trang trắng hoặc phụ lục người nhận không yêu cầu. Dùng [Tách PDF](/tach-pdf), chọn **Theo khoảng trang**, nhập các trang cần giữ (ví dụ `1-3, 6`) và đánh dấu ô **Gộp tất cả khoảng đã chọn thành một file PDF**. File mới chỉ chứa những trang đó nên nhẹ hơn, sau đó nén tiếp nếu cần.

### Chia thành nhiều file nhỏ

Khi cổng nộp cho phép tải nhiều file nhưng giới hạn từng file, dùng [Tách PDF](/tach-pdf) với chế độ **Cứ N trang một file** để chia đều. Chi tiết xem [cách tách trang PDF](/huong-dan/cach-tach-trang-pdf).

### Nộp dưới dạng ảnh

Một số nơi nhận ảnh JPG thay vì PDF, ví dụ khi tải ảnh giấy tờ lên từng ô riêng. Khi đó dùng [PDF sang ảnh](/pdf-sang-anh), chọn định dạng **JPG** và độ phân giải **150 DPI · chuẩn**, rồi tải từng ảnh hoặc **Tải tất cả (.zip)**. JPG ở 150 DPI thường nhẹ hơn nhiều so với PNG cùng độ phân giải.

### Email báo file quá lớn

Gmail giới hạn tệp đính kèm khoảng 25 MB; vượt mức này, file thường được chuyển thành đường link Google Drive. Nếu người nhận cần file đính kèm thật sự, hãy nén hoặc chia file cho vừa giới hạn.

## Lỗi thường gặp

- **Báo file có mật khẩu**: công cụ không nén được file có mật khẩu mở. Nếu bạn biết mật khẩu, gỡ bằng [Mở khoá PDF](/mo-khoa-pdf) rồi nén bản mới.
- **Báo trình duyệt không hỗ trợ nén ảnh trong nền**: lúc này công cụ chỉ sắp xếp gọn cấu trúc file nên giảm rất ít. Hãy mở lại bằng Chrome, Edge hoặc Firefox bản mới.
- **Giữ chữ nhưng giảm ít dù file có nhiều ảnh**: ảnh có nền trong suốt, ảnh hệ màu in ấn (CMYK) và một số kiểu ảnh đặc biệt của máy scan được giữ nguyên để tránh sai màu. Với file như vậy, chế độ scan thường hiệu quả hơn.

## Cách khác để giảm dung lượng

- **Xuất lại từ file gốc**: nếu PDF được tạo từ Word, khi lưu thành PDF bạn có thể chọn kích thước tối thiểu (Minimum size) trong Word; hoặc nén ảnh trong Word trước khi xuất.
- **macOS**: ứng dụng Xem trước có bộ lọc Reduce File Size khi xuất PDF, nhưng thường làm ảnh khá mờ.
- **Chụp lại ở độ phân giải thấp hơn**: với giấy tờ chụp bằng điện thoại, ảnh 2–3 nghìn điểm ảnh cạnh dài đã đủ đọc rõ một trang A4.

## Về quyền riêng tư

Cả hai chế độ nén đều chạy trong trình duyệt trên máy bạn. File không được tải lên máy chủ, nên bạn có thể nén giấy tờ tuỳ thân, bảng lương hay hợp đồng mà không phải gửi chúng cho bên thứ ba.
