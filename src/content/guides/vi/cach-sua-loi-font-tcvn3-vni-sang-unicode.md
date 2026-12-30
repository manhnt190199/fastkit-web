---
title: "Cách sửa lỗi font TCVN3, VNI sang Unicode | FastKit"
description: "Sửa văn bản cũ hiện thành “Céng hoµ x· héi” hay “Coäng hoaø”: nhận biết bảng mã, chuyển sang Unicode và tránh mất chữ ư khi sao chép."
h1: "Cách sửa lỗi font TCVN3 (.VnTime), VNI sang Unicode"
lead: "Mở công văn, giáo án hay hồ sơ cũ mà chữ biến thành ký hiệu lạ? Bài này giúp bạn nhận ra văn bản đang dùng bảng mã nào, chuyển sang Unicode đọc được ở mọi máy và xử lý các lỗi hay gặp như mất chữ ư, chữ hoa bị lẫn chữ thường."
tools: [legacy-to-unicode, remove-accents, text-cleaner]
published: "2026-12-11"
updated: "2026-12-11"
faq:
  - q: "Mở file Word cũ thấy “QuyÕt ®Þnh” là lỗi gì?"
    a: "Đó là văn bản gõ bằng bảng mã TCVN3 (font .VnTime, .VnArial) nhưng máy không có font này hoặc văn bản đã bị chép sang nơi dùng Unicode. Nội dung không hỏng, chỉ cần chuyển mã sang Unicode là đọc được."
  - q: "Vì sao sau khi chuyển, chữ “trường” lại thành “trờng”?"
    a: "Trong TCVN3, chữ ư được lưu bằng một ký tự vô hình (soft hyphen). Nếu ký tự này bị mất khi sao chép hoặc bị một công cụ làm sạch xoá đi, chữ ư biến mất theo. Hãy chép lại trực tiếp từ tài liệu gốc và chỉ làm sạch văn bản sau khi đã chuyển mã."
  - q: "Có cần cài font .VnTime để đọc văn bản cũ không?"
    a: "Cài font chỉ giúp xem trên đúng máy đó; gửi sang máy khác, điện thoại hay đưa lên web vẫn lỗi. Chuyển hẳn sang Unicode rồi dùng font Times New Roman, Arial là cách bền hơn."
  - q: "Văn bản đã là Unicode nhưng tìm kiếm trong Word không ra chữ có dấu, tại sao?"
    a: "Có thể văn bản dùng Unicode tổ hợp: dấu được lưu tách khỏi chữ cái. Nhìn giống hệt nhưng máy coi là khác. Dùng công cụ Làm sạch văn bản với tuỳ chọn chuẩn hoá NFC để gộp về dạng dựng sẵn."
---

## Văn bản của bạn đang dùng bảng mã nào?

Trước khi có Unicode, văn bản tiếng Việt được gõ bằng các bảng mã riêng, phổ biến nhất là TCVN3 (còn gọi là ABC) và VNI Windows. Máy không có font tương ứng sẽ hiện ra ký tự lạ. Nhìn vào kiểu lỗi là đoán được bảng mã:

| Bạn nhìn thấy | Bảng mã gốc | Font thường gặp |
|---|---|---|
| “Céng hoµ x· héi”, “QuyÕt ®Þnh”, nhiều ký tự §, µ, Ö | TCVN3 (ABC) | .VnTime, .VnArial |
| Tiêu đề kiểu “CéNG HOµ”, chữ in hoa lẫn ký hiệu | TCVN3 chữ hoa | .VnTimeH, .VnArialH |
| “Coäng hoaø”, “Quyeát ñònh”, sau nguyên âm hay có ä, ø, ù | VNI Windows | VNI-Times, VNI-Helve |
| Chữ hiển thị đúng nhưng tìm kiếm, sắp xếp sai | Unicode tổ hợp | Bất kỳ |

Ba dòng đầu cần chuyển mã. Dòng cuối đã là Unicode, chỉ cần chuẩn hoá (xem phần sau).

## Chuyển sang Unicode trên FastKit

1. Mở tài liệu cũ bằng Word hoặc LibreOffice. Bấm **Ctrl A** rồi **Ctrl C** để chép phần chữ bị lỗi. Công cụ nhận văn bản dán vào, không nhận tải lên tệp .doc.
2. Mở [TCVN3/VNI sang Unicode](/chuyen-tcvn3-vni-sang-unicode), dán vào ô **Văn bản bị lỗi font**.
3. Để ô **Bảng mã nguồn** ở **Tự nhận dạng**. Công cụ thử giải mã theo từng bảng mã và chọn cách cho ra nhiều âm tiết tiếng Việt hợp lệ nhất.
4. Đọc dòng gợi ý dưới ô **Kết quả Unicode**. Nếu thấy “chưa chắc chắn”, hãy đọc kỹ kết quả và thử chọn tay bảng mã khác.
5. Bấm **Sao chép** hoặc **Tải .txt**.
6. Dán lại vào Word, bôi đen toàn bộ và đổi font sang một font Unicode như Times New Roman hoặc Arial.

Kết quả hiện ngay khi bạn dán, không cần bấm nút chuyển. Nếu văn bản vốn đã là Unicode, công cụ báo “Văn bản có vẻ đã là Unicode — không cần chuyển” và giữ nguyên.

### Ví dụ chuyển mã

| Văn bản lỗi | Bảng mã | Kết quả |
|---|---|---|
| Thµnh phè Hå ChÝ Minh | TCVN3 | Thành phố Hồ Chí Minh |
| Hä vµ tªn | TCVN3 | Họ và tên |
| Tröôøng Ñaïi hoïc | VNI Windows | Trường Đại học |
| Phöông aùn | VNI Windows | Phương án |

## Lỗi mất chữ “ư” khi chuyển TCVN3

Đây là lỗi khó nhận ra nhất. Trong TCVN3, chữ “ư” được lưu bằng ký tự soft hyphen (gạch nối mềm), một ký tự thường không hiển thị. Nếu nó bị rơi mất trên đường sao chép, “trường học” sẽ thành “trờng học”, “phương” thành “phơng”.

Cách phòng:

- Chép trực tiếp từ Word hoặc LibreOffice, không qua một trình soạn thảo trung gian.
- **Không** chạy công cụ làm sạch trước khi chuyển mã. Trong [Làm sạch văn bản](/lam-sach-van-ban), tuỳ chọn **Xoá ký tự ẩn (độ rộng 0, BOM, soft hyphen)** được bật sẵn và sẽ xoá đúng ký tự đang mang chữ ư.
- Sau khi chuyển, dùng chức năng tìm kiếm trong Word tìm “ờng”, “ơng” để soát các chữ có thể bị thiếu ư.

## Tiêu đề in hoa bị lẫn chữ thường

Font TCVN3 thường (.VnTime) không có chỗ cho chữ in hoa có dấu thanh. Người soạn khi xưa phải đổi sang font chữ hoa riêng như .VnTimeH cho tiêu đề. Hai font dùng chung mã, nên nếu giải mã nhầm, “QUYẾT ĐỊNH” sẽ ra “QUYếT địNH”.

Khi gặp kiểu kết quả này, chép riêng phần tiêu đề, chọn tay **TCVN3 chữ hoa – font .VnTimeH, .VnArialH…** trong ô **Bảng mã nguồn**. Tài liệu trộn nhiều font thì nên chuyển từng đoạn.

## Chuyển cả bảng tính Excel

Công cụ chỉ đổi các ký tự mã cũ, giữ nguyên dấu tab và xuống dòng. Vì vậy bạn có thể chọn một vùng ô trong Excel, chép, dán vào công cụ, rồi chép kết quả dán lại vào ô đầu tiên của vùng cũ. Dữ liệu sẽ trở về đúng cột, đúng dòng. Sau đó đổi font của vùng đó sang font Unicode.

## Làm gì tiếp sau khi có văn bản Unicode

- **Chuẩn hoá và dọn văn bản**: tài liệu cũ thường dùng nhiều dấu cách để canh lề. Dán kết quả vào [Làm sạch văn bản](/lam-sach-van-ban), giữ các tuỳ chọn mặc định như **Gộp nhiều khoảng trắng thành một** và **Chuẩn hoá Unicode NFC (sửa chữ có dấu bị tách)**.
- **Tạo tên file, mã hồ sơ không dấu**: dán vào [Bỏ dấu tiếng Việt](/bo-dau-tieng-viet), chọn **chữ thường** nếu cần, chữ đ được đổi thành d.

## Trên điện thoại

Văn bản lỗi font thường đến qua Zalo hoặc email. Trong ứng dụng xem tệp, nhấn giữ để chọn và sao chép đoạn chữ, mở công cụ trên trình duyệt điện thoại và dán vào ô nhập. Bấm **Sao chép** ở kết quả rồi dán vào tin nhắn hoặc ghi chú. Với tài liệu dài hoặc nhiều bảng, nên làm trên máy tính để dễ dán lại đúng vị trí.

## Lỗi thường gặp

| Hiện tượng | Cách xử lý |
|---|---|
| Kết quả vẫn còn ký tự lạ | Chọn tay bảng mã khác trong **Bảng mã nguồn** |
| “trờng”, “phơng” thiếu chữ ư | Chép lại từ tài liệu gốc, không làm sạch trước khi chuyển |
| Tiêu đề in hoa thành “QUYếT địNH” | Chuyển riêng tiêu đề với **TCVN3 chữ hoa** |
| Mất chữ đậm, nghiêng, bảng biểu | Định dạng không đi theo văn bản dán; dán lại vào đúng chỗ cũ trong tài liệu |
| Dán vào Word vẫn hiện lỗi | Đoạn đó vẫn đang để font .VnTime hoặc VNI; đổi sang Times New Roman |

Công cụ hỗ trợ TCVN3 và VNI Windows. Các kiểu mã ít gặp hơn như VIQR (dạng “Vie^.t Nam”) hay bảng mã VNI dành cho DOS chưa được hỗ trợ.

## Các cách khác

Bộ gõ Unikey trên Windows có công cụ chuyển mã clipboard, phù hợp khi bạn đã cài sẵn và quen dùng. Một số tài liệu có thể giữ định dạng tốt hơn khi chuyển bằng công cụ trên máy. Cách dán vào trình duyệt nhanh hơn khi bạn chỉ cần sửa vài đoạn, đang dùng máy không cài được phần mềm hoặc dùng điện thoại.

## Về nội dung văn bản

Việc chuyển mã diễn ra ngay trên trình duyệt của bạn. Nội dung không được gửi lên máy chủ, nên có thể dùng cả với hồ sơ, công văn nội bộ.
