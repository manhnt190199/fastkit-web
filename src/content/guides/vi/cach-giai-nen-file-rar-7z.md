---
title: "Cách giải nén file RAR, 7Z không cần WinRAR | FastKit"
description: "Mở file .rar, .7z ngay trên trình duyệt máy tính hoặc điện thoại, lấy riêng file cần dùng, đổi sang ZIP để gửi tiếp. Biết trước giới hạn và lỗi hay gặp."
h1: "Cách giải nén file RAR, 7Z khi máy không có WinRAR"
lead: "Nhận được file .rar hay .7z qua email, Zalo nhưng máy cơ quan không cài được phần mềm, hoặc bạn đang dùng điện thoại? Bài này hướng dẫn mở file nén ngay trong trình duyệt, lấy đúng file cần dùng và xử lý các trường hợp có mật khẩu, chia nhiều phần hay bị hỏng."
tools: [extract-archive, create-zip, archive-converter]
published: "2026-12-11"
updated: "2026-12-11"
faq:
  - q: "Máy không có WinRAR thì mở file RAR bằng cách nào?"
    a: "Bạn có thể mở bằng công cụ giải nén chạy trong trình duyệt: thả file .rar vào, xem danh sách bên trong và tải về file cần dùng. Cách này không cần cài đặt, phù hợp với máy cơ quan hoặc điện thoại."
  - q: "File RAR có mật khẩu có giải nén online được không?"
    a: "Hiện công cụ của FastKit chỉ giải được ZIP có mật khẩu. RAR và 7Z có mật khẩu cần mở bằng WinRAR hoặc 7-Zip trên máy tính, dĩ nhiên với điều kiện bạn có mật khẩu."
  - q: "Nhận được file .part1.rar, .part2.rar thì làm sao?"
    a: "Đó là file RAR chia nhiều phần, phải có đủ tất cả các phần và giải nén bằng WinRAR hoặc 7-Zip trên máy tính. Công cụ trên trình duyệt chỉ đọc một file nén hoàn chỉnh."
  - q: "Giải nén xong, các file được lưu ở đâu?"
    a: "Mỗi file bạn tải về được lưu vào thư mục tải xuống của trình duyệt. Khi tải nhiều file một lúc, công cụ gói chúng thành một file ZIP, vì ZIP mở được sẵn trên Windows, macOS, Android và iPhone."
  - q: "Đổi RAR sang ZIP có làm mất file bên trong không?"
    a: "Không. Từng file được giải nén rồi nén lại nguyên vẹn. Chỉ liên kết (symlink) và thư mục rỗng không được giữ, ngày sửa đổi gốc của file cũng không được giữ."
---

## Vì sao máy không mở được file RAR, 7Z

ZIP là định dạng nén mà Windows, macOS, Android và iPhone đều mở được sẵn. RAR và 7Z thì khác: nhiều máy, nhất là điện thoại và máy tính cơ quan bị khoá cài đặt, không có sẵn chương trình đọc hai định dạng này. Bấm đúp vào file .rar khi đó chỉ nhận được câu hỏi “mở bằng ứng dụng nào”.

**Cách nhanh nhất:** mở [Giải nén file ZIP, RAR, 7Z](/giai-nen-file), thả file vào, tick các file cần lấy rồi tải về. Không cần cài thêm gì.

## Giải nén RAR, 7Z trên FastKit

1. Mở [Giải nén file ZIP, RAR, 7Z](/giai-nen-file). Kéo thả file vào khung **Kéo thả file ZIP, RAR, 7Z, TAR.GZ vào đây**, hoặc bấm vào khung để chọn file.
2. Công cụ chỉ đọc danh sách trước, chưa giải nén gì, nên kể cả file nặng cũng hiện ra nhanh. Dòng tóm tắt cho biết số file và tổng dung lượng sau khi giải nén.
3. Xem mục **Nội dung file nén**. Thư mục có thể mở hoặc thu gọn. Nếu có hơn 10 file, ô **Tìm file** giúp lọc theo tên, ví dụ gõ “.pdf” hoặc “hop dong”.
4. Lấy một file: bấm nút **Tải về** ở cuối dòng của file đó.
5. Lấy nhiều file: tick các file, hoặc tick ô cạnh tên thư mục để chọn cả thư mục, rồi bấm **Tải … file đã chọn (.zip)**.
6. Lấy toàn bộ: bấm **Tải tất cả (.zip)**. File tải về có đuôi “-giai-nen.zip” và mở được ngay trên mọi máy.

Nếu bên cạnh tên file có biểu tượng ổ khoá, file đó có mật khẩu. Với ZIP, nhập vào ô **Mật khẩu file nén** trước khi tải. Mật khẩu chỉ dùng trên máy bạn để giải mã.

## Những định dạng mở được và giới hạn

| Mở được | Chưa mở được |
|---|---|
| ZIP, kể cả ZIP có mật khẩu | RAR, 7Z có mật khẩu |
| RAR (cả RAR4 và RAR5) | RAR chia nhiều phần (.part1.rar, .part2.rar…) |
| 7Z | File .bz2, .xz chứa một file đơn (không phải TAR) |
| TAR, TAR.GZ (TGZ), TAR.BZ2, TAR.XZ, file .gz | |

Về dung lượng: file nén tối đa 100 MB; mỗi lần tải, tổng dữ liệu sau giải nén tối đa 500 MB; công cụ đọc tối đa 10.000 mục. Giới hạn này giúp chặn các “bom nén” chỉ vài KB nhưng giải ra hàng chục GB làm treo máy.

Mẹo: nếu tổng dung lượng bên trong vượt 500 MB nhưng file nén vẫn dưới 100 MB, bạn không cần bỏ cuộc. Hãy tick một phần file, tải về, rồi chọn phần tiếp theo. Mỗi lần tải được tính riêng.

## Làm trên điện thoại

Trên iPhone, ứng dụng Tệp mở được ZIP nhưng không mở được RAR, 7Z. Trên Android, tuỳ ứng dụng quản lý file của từng hãng. Với công cụ trên trình duyệt, cách làm giống máy tính:

1. Tải file .rar từ Zalo hoặc email về máy trước.
2. Mở trang giải nén trên Chrome hoặc Safari, chạm vào khung chọn file và chọn file vừa tải.
3. Ưu tiên bấm **Tải về** từng file cần dùng, ví dụ một file PDF hoặc ảnh. File tải riêng mở được ngay, không phải giải nén thêm một lần ZIP nữa.

Trình duyệt phải nạp cả file nén vào bộ nhớ, nên file gần 100 MB có thể chạy chậm trên điện thoại cũ. Khi đó hãy đóng bớt tab hoặc làm trên máy tính.

## Đổi RAR, 7Z sang ZIP để gửi tiếp

Nếu bạn cần chuyển file cho người khác mà không muốn họ gặp lại cảnh “không mở được”, hãy đổi sang ZIP:

1. Mở [RAR sang ZIP](/rar-sang-zip) hoặc [7Z sang ZIP](/7z-sang-zip). Trang chung là [Đổi định dạng file nén](/chuyen-doi-file-nen).
2. Thả file vào. Ở mục **Chuyển sang**, giữ **ZIP**; chọn **TAR.GZ** chỉ khi bạn đưa file lên máy chủ Linux.
3. Chọn **Mức nén**: **Nhanh**, **Cân bằng** hoặc **Nhỏ nhất**. Ảnh, video và file đã nén sẵn được lưu nguyên vì nén lại không làm chúng nhỏ hơn.
4. Bấm **Chuyển đổi** rồi tải file mới.

Công cụ không tạo được file RAR hay 7Z: RAR là định dạng độc quyền, còn 7Z chưa có bộ ghi chạy được trên trình duyệt. Một lưu ý nữa: khi đổi ZIP có mật khẩu, file kết quả sẽ không còn mật khẩu.

Muốn gom lại một phần file đã giải nén cùng tài liệu khác thành một gói mới, dùng [Nén file thành ZIP](/nen-file-zip). Công cụ này nhận tối đa 1.000 file mỗi lần, mỗi file không quá 100 MB, tổng không quá 300 MB, và lưu tên tiếng Việt dạng Unicode nên hiển thị đúng ở máy nhận. Nó chưa đặt được mật khẩu cho ZIP.

## Lỗi thường gặp

| Thông báo, hiện tượng | Nguyên nhân | Cách xử lý |
|---|---|---|
| “… được mã hoá theo cách công cụ chưa giải được” | RAR hoặc 7Z có mật khẩu | Mở bằng WinRAR hoặc 7-Zip trên máy tính |
| “… bị hỏng hoặc tải về chưa trọn vẹn” | Tải file bị ngắt giữa chừng | Tải lại file gốc rồi thử lại |
| Chỉ hiện một phần danh sách, báo hỏng ở phần sau | File bị cắt cụt | Lấy những file đọc được, xin người gửi file khác |
| “Dữ liệu sau giải nén vượt giới hạn…” | Tổng dung lượng chọn tải quá 500 MB | Chọn ít file hơn và tải nhiều lần |
| “Mật khẩu không đúng” | Sai chữ hoa, chữ thường hoặc gõ thừa dấu cách | Gõ lại, chú ý phân biệt hoa thường |
| Tên file tiếng Việt hiện ký tự lạ | ZIP tạo bằng công cụ cũ không lưu tên dạng Unicode | Nội dung vẫn nguyên, chỉ cần đổi lại tên sau khi tải |

## Các cách khác

Nếu dùng máy tính cá nhân và thường xuyên nhận file nén lớn, cài 7-Zip (miễn phí) hoặc WinRAR vẫn là cách tiện nhất: không giới hạn dung lượng, mở được file có mật khẩu và RAR chia nhiều phần. Windows 11 ở các bản cập nhật gần đây cũng mở được RAR, 7Z ngay trong File Explorer. Công cụ trên trình duyệt hợp khi bạn không được cài phần mềm, đang dùng điện thoại hoặc chỉ cần lấy vài file.

## An toàn và quyền riêng tư

File nén được đọc và giải nén ngay trong trình duyệt, không tải lên máy chủ. Tên file bên trong được làm sạch (bỏ “../”, ký tự ổ đĩa) trước khi hiển thị, và công cụ không bao giờ mở hay chạy file nào. Dù vậy, file .exe hoặc file Office có macro từ người lạ vẫn có thể nguy hiểm khi bạn mở trên máy, nên quét virus trước khi chạy.
