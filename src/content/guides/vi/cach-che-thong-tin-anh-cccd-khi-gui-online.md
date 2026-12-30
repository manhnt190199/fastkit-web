---
title: "Cách che thông tin ảnh CCCD khi gửi online | FastKit"
description: "Che số định danh, mã QR, địa chỉ trên ảnh CCCD trước khi gửi qua Zalo, email. Cách tô đen đúng, chèn chữ mục đích sử dụng, xoá vị trí GPS và che file PDF."
h1: "Cách che thông tin trên ảnh CCCD trước khi gửi online"
lead: "Bạn được yêu cầu gửi ảnh căn cước để đặt phòng, làm thẻ thành viên hay nhận hàng, nhưng không muốn lộ toàn bộ thông tin cá nhân? Bài này chỉ cách che đúng phần cần che và đánh dấu mục đích để ảnh khó bị dùng lại."
tools: [blur-region, watermark-image, remove-exif, redact-pdf]
published: "2026-12-11"
updated: "2026-12-11"
faq:
  - q: "Ảnh CCCD đã che có dùng để xác minh tài khoản ngân hàng được không?"
    a: "Thường là không. Ngân hàng, ví điện tử và các thủ tục định danh điện tử cần ảnh đầy đủ để đối chiếu. Với những nơi này, hãy làm trong ứng dụng chính thức của họ thay vì gửi ảnh qua tin nhắn. Chỉ che khi bên nhận không thực sự cần phần thông tin đó."
  - q: "Mã QR trên thẻ căn cước có cần che không?"
    a: "Nên che. Mã QR trên thẻ lưu lại nhiều thông tin cá nhân in trên thẻ, ai có ảnh rõ nét đều quét được bằng điện thoại. Che chữ mà để nguyên mã QR là chưa đủ."
  - q: "Làm mờ hay tô đen số CCCD thì an toàn hơn?"
    a: "Tô đen an toàn nhất cho dãy số. Làm mờ và khảm phù hợp với khuôn mặt hay chi tiết không quá nhạy cảm. Dù chọn kiểu nào, hãy phóng to ảnh kết quả để chắc chắn không đọc lại được."
  - q: "Gửi ảnh CCCD qua Zalo có bị lộ vị trí chụp không?"
    a: "Tuỳ cách gửi. Gửi dưới dạng file thường giữ nguyên ảnh gốc, kể cả toạ độ GPS nếu điện thoại có ghi. Ảnh đã qua công cụ che thông tin được lưu lại từ đầu nên không còn các thông tin này."
---

## Vì sao không nên gửi ảnh CCCD nguyên vẹn

Một ảnh chụp hai mặt căn cước chứa gần như đủ dữ liệu để người khác mạo danh bạn: họ tên, ngày sinh, số định danh, nơi thường trú, ảnh chân dung. Ảnh gửi qua tin nhắn có thể bị lưu, chuyển tiếp hoặc lộ ra khi tài khoản của người nhận bị chiếm.

Nhiều nơi chỉ cần xác nhận họ tên hoặc ngày sinh, ví dụ đặt phòng, đăng ký thẻ thành viên, giao nhận hàng giá trị. Trong những trường hợp đó, bạn che phần không cần thiết và ghi rõ mục đích sử dụng ngay trên ảnh. Nếu bên nhận là ngân hàng hay cơ quan nhà nước làm thủ tục định danh, hãy dùng kênh chính thức của họ và không tự ý che.

## Nên che phần nào trên thẻ

Không có quy định chung về việc che phần nào. Cách hợp lý là hỏi bên nhận họ cần thông tin gì, rồi che phần còn lại. Những vùng hay bị bỏ sót:

| Vị trí | Vì sao cần chú ý |
| --- | --- |
| Số định danh cá nhân (12 số) | Thông tin dễ bị lợi dụng nhất, nên che nếu bên nhận không cần |
| Mã QR ở mặt trước | Quét được ra nhiều thông tin in trên thẻ, kể cả khi bạn đã che phần chữ |
| Dải ký tự máy đọc ở mặt sau | Ba dòng chữ in hoa và ký hiệu `<` chứa lại số thẻ, họ tên, ngày sinh |
| Nơi thường trú, quê quán | Lộ địa chỉ nhà |
| Vân tay, đặc điểm nhận dạng | Không có lý do gì để gửi cho bên ngoài |

Mẫu thẻ ở mỗi thời kỳ bố trí khác nhau, hãy nhìn kỹ thẻ của mình. Nguyên tắc: còn đọc được hay quét được một thông tin thì thông tin đó chưa được che.

## Bước 1: Che thông tin trên ảnh

Mở [Làm mờ, che thông tin trên ảnh](/lam-mo-che-anh) và chọn ảnh chụp thẻ (JPG, PNG, WebP hoặc HEIC đều được).

1. Ở mục **Kiểu che cho vùng mới / vùng đang chọn**, chọn **Tô đen** cho dãy số và mã QR.
2. Kéo chuột hoặc ngón tay trên ảnh để vẽ khung quanh vùng cần che. Vẽ rộng hơn chữ một chút để không lộ nét ở mép.
3. Vẽ tiếp các khung khác. Mỗi khung có thể dùng kiểu che riêng: ví dụ **Tô đen** cho số định danh, **Khảm (pixel)** cho ảnh chân dung nếu bên nhận không cần thấy mặt.
4. Bấm vào khung để chọn, kéo để di chuyển, kéo góc dưới phải để đổi cỡ. Khung vẽ nhầm thì bấm **Xoá vùng**.
5. Chỉnh **Độ mạnh** (1–10) nếu dùng làm mờ hoặc khảm. Độ mạnh càng cao, khối khảm càng lớn.
6. Bấm **Lưu ảnh đã che** và tải về.

Ảnh tải về được vẽ lại hoàn toàn: điểm ảnh trong vùng che bị thay bằng điểm ảnh mới, không còn lớp nào để gỡ ra. Cách này khác hẳn việc vẽ hình đen bằng công cụ chỉnh ảnh rồi gửi file dự án có nhiều lớp.

## Bước 2: Ghi mục đích sử dụng lên ảnh

Một dòng chữ như "Chỉ dùng để nhận phòng khách sạn ABC, ngày 12/12/2026" khiến ảnh khó bị tái sử dụng cho việc khác. Nếu kẻ gian định dùng ảnh để đăng ký dịch vụ, dòng chữ chạy ngang thẻ sẽ là dấu hiệu bất thường rõ ràng.

Mở [Chèn watermark vào ảnh](/chen-watermark-anh) và chọn ảnh đã che ở bước 1:

1. Ở **Loại watermark**, chọn **Chữ** và gõ nội dung vào ô **Nội dung chữ** (hỗ trợ đủ dấu tiếng Việt).
2. Ở **Bố cục**, chọn **Lát chéo khắp ảnh** để chữ phủ cả thẻ, không thể cắt bỏ bằng cách crop một góc.
3. Chỉnh **Độ mờ đục** khoảng 30–50% để chữ rõ nhưng vẫn đọc được thông tin bên dưới. Đổi **Màu chữ** sang đen hoặc đỏ nếu thẻ có nền sáng; giữ **Đổ bóng** để chữ nổi trên mọi nền.
4. Chỉnh **Kích thước** và **Góc xoay** cho chữ chạy chéo qua phần ảnh chân dung và họ tên.
5. Bấm **Chèn watermark** rồi tải ảnh về.

Ghi cụ thể tên bên nhận và ngày gửi. Một dòng chung chung như "Bản sao" không ngăn được ai.

## Bước 3: Kiểm tra thông tin ẩn trong file

Ảnh chụp bằng điện thoại thường kèm thông tin EXIF: tên máy, thời điểm chụp và có thể cả toạ độ GPS, tức là vị trí nhà bạn. Ảnh đã đi qua công cụ che thông tin hoặc chèn watermark được lưu lại từ đầu, nên các thông tin này không còn.

Nếu bạn gửi ảnh thẻ mà không cần che gì (ví dụ bên nhận cần ảnh đầy đủ), vẫn nên xoá EXIF trước. Mở [Xoá thông tin EXIF](/xoa-exif-anh), xem mục **Thông tin tìm thấy** để biết ảnh đang chứa gì, rồi bấm **Xoá thông tin**. Công cụ chỉ cắt bỏ khối thông tin, không nén lại ảnh nên chất lượng giữ nguyên.

## Nếu giấy tờ ở dạng PDF

Bản scan CCCD, hợp đồng hay sao kê thường là PDF. Đừng tô đen bằng cách vẽ hình chữ nhật trong trình đọc PDF: hình chỉ nằm đè lên trên, chữ bên dưới vẫn còn trong file và có thể sao chép ra.

Dùng [Che thông tin PDF](/che-thong-tin-pdf): kéo trên trang để vẽ ô che, chọn **Độ nét trang đã che**, rồi bấm **Che và lưu PDF**. Trang có ô che được chuyển thành ảnh nên chữ gốc trên trang đó bị xoá thật; các trang không che giữ nguyên. Sau khi tải về, thử bôi đen và sao chép vùng đã che để tự kiểm tra. Muốn khoá file trước khi gửi, xem [cách đặt mật khẩu file PDF](/huong-dan/cach-dat-mat-khau-file-pdf).

## Làm trên điện thoại

Cả ba công cụ đều chạy trên trình duyệt điện thoại. Mẹo khi vẽ khung che bằng ngón tay: xoay ngang máy để ảnh to hơn, vẽ khung lớn trước rồi kéo góc dưới phải để thu lại cho vừa. Sau khi tải về, gửi ảnh dưới dạng file hoặc ảnh thường đều được, vì ảnh đã không còn thông tin vị trí.

## Lỗi thường gặp

**Vẫn đọc được vài chữ số ở mép.** Khung che vẽ sát quá. Chọn lại khung đó và kéo rộng ra.

**Che chữ nhưng quên mã QR.** Kiểm tra lại cả hai mặt thẻ trước khi gửi, đặc biệt mã QR và dải ký tự máy đọc ở mặt sau.

**Làm mờ nhẹ vẫn đoán được số.** Với dãy số, luôn chọn Tô đen. Làm mờ hợp với khuôn mặt hơn.

**Watermark che mất thông tin bên nhận cần.** Giảm Độ mờ đục hoặc Kích thước, hoặc đổi sang **Một vị trí** và đặt chữ ở vùng ít chữ hơn.

## Riêng tư khi dùng các công cụ này

Ảnh và file PDF được xử lý ngay trong trình duyệt trên máy bạn, không tải lên máy chủ nào. Dù vậy, cách an toàn nhất vẫn là gửi ít thông tin nhất có thể và chỉ gửi cho đúng người cần nhận.
