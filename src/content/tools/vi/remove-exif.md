---
title: "Xoá EXIF, vị trí GPS khỏi ảnh online | FastKit"
description: "Xem và xoá thông tin EXIF, toạ độ GPS, tên máy chụp, ngày chụp khỏi ảnh JPG, PNG, WebP. Không nén lại ảnh, giữ nguyên chất lượng, chạy trên trình duyệt."
h1: "Xoá thông tin EXIF khỏi ảnh"
lead: "Ảnh chụp điện thoại thường kèm vị trí GPS, tên máy và thời điểm chụp. Xem ảnh đang chứa gì, rồi xoá sạch trước khi đăng lên mạng hoặc gửi cho người lạ."
faq:
  - q: "EXIF là gì và vì sao nên xoá?"
    a: "EXIF là thông tin đi kèm ảnh: máy chụp, thông số, ngày giờ và có thể cả toạ độ GPS nơi chụp. Gửi file ảnh gốc là gửi kèm những thông tin này, ví dụ để lộ địa chỉ nhà."
  - q: "Xoá EXIF có làm giảm chất lượng ảnh không?"
    a: "Không. Công cụ chỉ cắt bỏ các khối thông tin, dữ liệu ảnh giữ nguyên từng byte. Chỉ khi bạn chọn Xoay thật rồi xoá hết thì ảnh có hướng xoay mới được lưu lại."
  - q: "Vì sao vẫn còn thẻ hướng xoay sau khi xoá?"
    a: "Ảnh chụp dọc trên điện thoại thường dựa vào thẻ này để hiển thị đúng chiều. Mặc định công cụ giữ lại đúng một thẻ đó; nó không chứa thông tin cá nhân."
  - q: "Công cụ xoá những gì?"
    a: "Với JPG: EXIF (kể cả GPS), XMP, IPTC, ghi chú và ảnh phụ đính kèm. Với PNG: các khối văn bản, eXIf, thời gian sửa. Với WebP: khối EXIF và XMP. Hồ sơ màu được giữ để màu không bị lệch."
  - q: "Ảnh có bị gửi đi đâu không?"
    a: "Không. Việc đọc và xoá thông tin diễn ra hoàn toàn trên trình duyệt của bạn."
---

## Cách xoá EXIF khỏi ảnh

1. Thả ảnh JPG, PNG hoặc WebP vào khung phía trên (tối đa 20 ảnh).
2. Xem mục **Thông tin tìm thấy** của từng ảnh: toạ độ GPS (nếu có), hãng và đời máy, ngày chụp, phần mềm đã chỉnh sửa…
3. Nếu ảnh có hướng xoay, chọn **Giữ hướng xoay** (khuyên dùng) hoặc **Xoay thật rồi xoá hết**.
4. Bấm **Xoá thông tin**. Công cụ đọc lại file mới để kiểm tra không còn thông tin cá nhân.
5. Tải từng ảnh hoặc tải tất cả dưới dạng .zip.

## Khi nào nên xoá thông tin ảnh?

- Đăng ảnh bán hàng, cho thuê nhà, rao vặt chụp tại nhà riêng.
- Gửi ảnh cho người lạ qua email, diễn đàn, nhóm chat.
- Chia sẻ ảnh của trẻ em, ảnh nơi làm việc.

Một số mạng xã hội tự xoá EXIF khi bạn đăng ảnh, nhưng gửi file qua email, lưu trữ đám mây hay một số ứng dụng nhắn tin có thể giữ nguyên file gốc. Tự xoá trước là cách chắc chắn nhất.

## Lưu ý

- Công cụ không xoá được những gì nằm ngay trong hình (biển số nhà, khuôn mặt, giấy tờ). Hãy dùng [Cắt ảnh](/cat-anh) để bỏ phần đó.
- Ảnh HEIC hãy chuyển sang JPG bằng [HEIC sang JPG](/heic-sang-jpg) trước; ảnh mới tạo ra đã không còn EXIF.
