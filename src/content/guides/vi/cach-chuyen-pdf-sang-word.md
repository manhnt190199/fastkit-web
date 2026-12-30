---
title: "Cách chuyển PDF sang Word sửa được | FastKit"
description: "Chuyển PDF sang Word (DOCX) để sửa nội dung: những gì giữ được, những gì phải chỉnh lại, và cách xử lý PDF scan hay lỗi font tiếng Việt."
h1: "Cách chuyển PDF sang Word để chỉnh sửa nội dung"
lead: "Bạn nhận một hợp đồng, biểu mẫu hay tài liệu dạng PDF và cần sửa lại? Bài này giúp bạn chuyển sang Word, biết trước phần nào giữ nguyên, phần nào phải chỉnh tay và làm gì với PDF scan."
tools: [pdf-to-word, pdf-to-text, word-to-pdf]
published: "2026-12-11"
updated: "2026-12-11"
faq:
  - q: "Vì sao file Word chỉ có ảnh, không sửa được chữ?"
    a: "PDF của bạn là bản scan hoặc ảnh chụp, trang không có lớp chữ thật. Công cụ không có chức năng nhận dạng chữ (OCR), nên trang đó được chèn vào Word dưới dạng ảnh. Bạn cần một phần mềm OCR để lấy chữ từ ảnh."
  - q: "Làm sao biết PDF có lớp chữ hay chỉ là ảnh scan?"
    a: "Mở PDF bằng trình đọc bất kỳ, thử bôi đen một dòng hoặc dùng Ctrl F tìm một từ trên trang. Bôi đen và tìm được thì có lớp chữ; nếu chỉ chọn được cả khối như một tấm ảnh thì đó là bản scan."
  - q: "Chuyển sang Word có giữ được bảng không?"
    a: "Chữ trong bảng được giữ theo từng hàng, các ô cách nhau bằng tab, nhưng khung bảng không được dựng lại. Bạn có thể bôi đen các dòng đó trong Word và dùng chức năng chuyển văn bản thành bảng (phân cách bằng tab)."
  - q: "Sửa xong muốn xuất lại PDF thì làm thế nào?"
    a: "Lưu file Word, rồi dùng chức năng Lưu thành PDF của Word hoặc công cụ Word sang PDF trên FastKit để tạo lại bản PDF."
---

## Trước khi chuyển: hiểu PDF khác Word ở đâu

PDF được làm ra để hiển thị giống hệt nhau trên mọi máy, không phải để sửa. Bên trong file, chữ được lưu thành từng mẩu kèm toạ độ trên trang; PDF không biết đâu là một đoạn văn, đâu là một ô bảng.

Vì vậy, chuyển PDF sang Word thực chất là **dựng lại** văn bản từ vị trí các mẩu chữ. Kết quả tốt hay không phụ thuộc nhiều vào loại PDF bạn có:

- **PDF xuất từ Word, Google Docs, phần mềm văn phòng**: có lớp chữ, chuyển tốt nhất.
- **PDF bố cục phức tạp** (tạp chí nhiều cột, tờ rơi, bảng biểu dày đặc): chuyển được chữ nhưng bố cục sẽ khác khá nhiều.
- **PDF scan hoặc ảnh chụp**: không có lớp chữ, không sửa được chữ nếu không có OCR.

Cách kiểm tra nhanh: mở PDF, thử bôi đen một dòng hoặc nhấn Ctrl F tìm một từ. Bôi đen được từng chữ nghĩa là file có lớp chữ.

## Các bước chuyển PDF sang Word

1. Mở [PDF sang Word](/pdf-sang-word), bấm **Chọn file** hoặc kéo thả file PDF vào khung.
2. Chọn có giữ tuỳ chọn **Ngắt trang giống bản PDF** hay không (giải thích ở phần dưới). Lựa chọn này được nhớ cho lần sau.
3. Bấm **Chuyển sang Word**. Thanh tiến trình hiện "Đang đọc trang…" cho từng trang, sau đó tạo file Word.
4. Đọc kỹ các thông báo trong kết quả: công cụ cho biết trang nào không có lớp chữ, trang nào có hình ảnh không được chép sang.
5. Bấm **Tải file .docx**, mở bằng Microsoft Word, LibreOffice Writer hoặc tải lên Google Docs để sửa.

## Giữ hay bỏ "Ngắt trang giống bản PDF"?

| Mục đích | Lựa chọn nên dùng |
|---|---|
| Sửa vài chỗ trong hợp đồng, biểu mẫu rồi xuất lại PDF | Giữ ngắt trang, để mỗi trang PDF bắt đầu một trang Word mới, dễ đối chiếu |
| Lấy nội dung để viết lại, ghép vào tài liệu khác | Bỏ ngắt trang, để nội dung chảy liền, không có khoảng trống cuối trang |
| Tài liệu nhiều trang có đoạn văn bị cắt ngang giữa hai trang | Bỏ ngắt trang, để đoạn văn liền mạch hơn |

## Những gì giữ được và những gì phải chỉnh lại

Công cụ ghép các mẩu chữ cùng hàng thành dòng, gộp các dòng thẳng lề thành đoạn văn và nhận ra tiêu đề nhờ cỡ chữ lớn hơn phần thân. Cụ thể:

**Thường giữ được**

- Đoạn văn, xuống dòng, căn giữa và căn phải.
- Cỡ chữ; tiêu đề được gắn kiểu Heading 1–3, nên bạn có thể tạo mục lục tự động trong Word.
- Chữ tiếng Việt có dấu, với PDF dùng font Unicode.
- Khổ giấy (lấy theo trang đầu tiên) và lề trang ước lượng từ vùng chữ.

**Thường phải chỉnh tay**

- **Chữ đậm, nghiêng**: phần lớn PDF không cho biết kiểu chữ của font nhúng, nên chữ ra dạng thường.
- **Bảng**: chữ giữ theo hàng, các ô cách nhau bằng tab, không có khung bảng. Trong Word, bôi đen các dòng đó rồi chọn chuyển văn bản thành bảng, phân cách bằng tab, là dựng lại được khá nhanh.
- **Hình ảnh trên trang có chữ**: không được chép sang Word. Nếu cần, chụp riêng hình bằng [PDF sang ảnh](/pdf-sang-anh) rồi chèn lại.
- **Văn bản nhiều cột, chú thích chân trang, hộp chữ**: có thể bị xếp lại khác thứ tự đọc.

Hãy rà lại toàn bộ file Word trước khi gửi, nhất là số liệu, ngày tháng và tên riêng.

## PDF scan: làm gì khi không có lớp chữ?

Với trang không có chữ, công cụ chèn nguyên trang dưới dạng ảnh để file Word vẫn đủ trang, nhưng bạn không sửa được chữ trên đó. FastKit không có chức năng nhận dạng chữ (OCR). Một số hướng xử lý:

- **Google Drive**: tải PDF lên Drive, bấm chuột phải và chọn mở bằng Google Tài liệu. Google sẽ nhận dạng chữ và tạo một tài liệu sửa được. Cách này gửi file lên máy chủ của Google, nên cân nhắc với giấy tờ nhạy cảm.
- **Phần mềm OCR trên máy** như các bản Adobe Acrobat có trả phí, hoặc ứng dụng quét tài liệu trên điện thoại có chức năng nhận dạng chữ.
- **Gõ lại** nếu chỉ cần sửa một hai trang ngắn — đôi khi nhanh hơn chỉnh sửa kết quả OCR nhiều lỗi.

## Chữ tiếng Việt bị lỗi, ra ký tự lạ

Nếu file Word hiện chữ kiểu "Céng hßa x· héi", PDF gốc được tạo bằng font mã hoá cũ như TCVN3 (ABC) hoặc VNI. Đó là chữ theo bảng mã cũ, không phải chữ bị mất, nên vẫn có thể chuyển về Unicode. Hãy dùng [Chuyển TCVN3, VNI sang Unicode](/chuyen-tcvn3-vni-sang-unicode) cho phần chữ đó, chi tiết trong bài [cách sửa lỗi font TCVN3, VNI sang Unicode](/huong-dan/cach-sua-loi-font-tcvn3-vni-sang-unicode).

## Chỉ cần lấy chữ, không cần định dạng

Nếu bạn chỉ muốn chép một đoạn trích dẫn, đếm chữ hay dán nội dung vào email, [PDF sang văn bản](/pdf-sang-van-ban) nhanh và gọn hơn. Công cụ lấy toàn bộ chữ, giữ xuống dòng theo từng dòng của trang; bạn bấm **Sao chép** hoặc **Tải file .txt**. Bạn có thể xem tất cả trang hoặc từng trang, và bật dòng phân cách giữa các trang.

## Sửa xong, xuất lại PDF

Sau khi chỉnh sửa trong Word, đa số trường hợp bạn cần gửi lại dưới dạng PDF. Có hai cách:

- Trong Word, dùng **Lưu thành** (Save As) hoặc **Xuất** (Export) và chọn định dạng PDF.
- Dùng [Word sang PDF](/word-sang-pdf) ngay trên trình duyệt, kể cả trên điện thoại. Xem [cách chuyển Word sang PDF](/huong-dan/cach-chuyen-word-sang-pdf) để chọn giữa chế độ nhanh và chất lượng cao.

## Cách khác để chuyển PDF sang Word

- **Microsoft Word bản máy tính** mở được trực tiếp file PDF và tự chuyển thành tài liệu sửa được. Kết quả với PDF đơn giản khá tốt, với bố cục phức tạp cũng sẽ lệch như mọi công cụ khác.
- **Google Docs** (mở PDF từ Drive) vừa chuyển vừa nhận dạng chữ, hợp với PDF scan, nhưng định dạng thường bị đơn giản hoá.

## Về quyền riêng tư

Công cụ PDF sang Word đọc file và tạo file .docx ngay trong trình duyệt của bạn, file không được tải lên máy chủ. Điều này phù hợp với hợp đồng, hồ sơ nhân sự hay tài liệu nội bộ mà bạn không muốn gửi cho dịch vụ bên ngoài.
