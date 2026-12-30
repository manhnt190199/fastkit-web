---
title: "Cách chuyển Excel sang PDF không bị cắt cột | FastKit"
description: "Xuất file Excel (XLSX, XLS) ra PDF vừa trang, không mất cột: chọn khổ giấy, hướng, thu nhỏ hay chia trang, lặp tiêu đề, khi nào dùng chế độ chất lượng cao."
h1: "Cách chuyển Excel sang PDF, xuất bảng tính không bị cắt cột"
lead: "Bảng lương, báo giá, bảng điểm xuất ra PDF hay bị tràn cột sang trang khác hoặc chữ bé tí. Bài này hướng dẫn chuyển Excel sang PDF trên trình duyệt, chọn cách dàn trang cho bảng rộng, và nói rõ chế độ nhanh với chế độ chất lượng cao khác nhau thế nào."
tools: [excel-to-pdf, merge-pdf, pdf-to-excel]
published: "2026-12-25"
updated: "2026-12-25"
faq:
  - q: "PDF tạo từ Excel có chọn, tìm kiếm được chữ không?"
    a: "Có, ở cả hai chế độ. Chế độ nhanh tự dàn trang và ghi chữ thật vào PDF bằng font tiếng Việt, nên bạn bôi đen, tìm và sao chép số liệu được."
  - q: "Vì sao ô có công thức lại hiện trống?"
    a: "Chế độ nhanh không tự tính công thức mà dùng giá trị kết quả Excel đã lưu trong file. File do một số phần mềm hoặc hệ thống xuất ra không lưu sẵn kết quả này. Hãy mở file bằng Excel, lưu lại rồi chuyển."
  - q: "Biểu đồ trong Excel có lên PDF không?"
    a: "Chế độ nhanh chưa in biểu đồ, hình ảnh, hộp chữ, định dạng có điều kiện và đầu trang, chân trang. Nếu cần những phần này, hãy dùng chế độ chất lượng cao (LibreOffice) trên máy tính."
  - q: "Chuyển Excel sang PDF trên điện thoại được không?"
    a: "Được với file .xlsx, bằng chế độ nhanh. Chế độ chất lượng cao chỉ chạy trên máy tính, nên file .xls đời cũ cần mở bằng ứng dụng bảng tính và lưu lại thành .xlsx trước."
  - q: "Đổi kiểu số 1.234,5 sang 1,234.5 có làm sai số liệu không?"
    a: "Không. Tuỳ chọn Kiểu số chỉ đổi cách hiển thị dấu phân cách hàng nghìn và phần thập phân, giá trị trong ô giữ nguyên."
  - q: "File Excel lớn cỡ nào thì chuyển được?"
    a: "Tối đa 50 MB mỗi file. Ở chế độ nhanh, bảng tính quá nhiều ô hoặc tạo ra quá 2.000 trang PDF sẽ được báo là quá lớn; khi đó hãy chọn bớt trang tính, đặt vùng in hoặc thử chế độ chất lượng cao."
---

## Vì sao xuất Excel ra PDF hay bị cắt cột?

Trang tính Excel không có khổ giấy, bảng có thể kéo dài sang phải tuỳ ý. Chỉ khi in hoặc xuất PDF, bảng mới phải nhét vào khổ A4 rộng chừng 21 cm: cột thừa bị đẩy sang trang sau, hoặc cả bảng bị thu nhỏ đến mức khó đọc.

Vì vậy cần quyết định trước: muốn **cả bảng nằm gọn chiều ngang một trang** hay **giữ cỡ chữ thật và chia cột sang trang sau**. Công cụ [Excel sang PDF](/excel-sang-pdf) cho bạn chọn rõ điều này.

## Các bước chuyển Excel sang PDF

1. Mở [Excel sang PDF](/excel-sang-pdf), bấm **Chọn file** hoặc kéo thả file .xlsx hay .xls vào khung. Tối đa 50 MB.
2. Với file .xlsx, công cụ đọc bảng tính và hiện các tuỳ chọn. Mục **Xem trước** ở cuối trang hiển thị tối đa 30 dòng × 12 cột đầu để bạn kiểm tra số liệu.
3. File có nhiều trang tính thì mục **Trang tính** cho chọn **Tất cả** hoặc **Chọn trang tính** rồi đánh dấu từng sheet. Sheet đang ẩn được bỏ qua.
4. Chọn **Khổ giấy**, **Hướng giấy**, **Cột rộng hơn trang giấy**, **Kiểu số** và hai ô đánh dấu (giải thích bên dưới).
5. Bấm **Tạo PDF**, chờ thanh "Đang tạo PDF…" chạy xong, rồi bấm **Tải về**. File PDF có cùng tên với file Excel.
6. Mở file PDF kiểm tra. Nếu bố cục chưa ưng và bạn đang dùng máy tính, bấm **Bố cục chưa giống bản gốc? Thử chế độ chất lượng cao** ngay bên dưới kết quả.

## Các tuỳ chọn của chế độ nhanh

Chế độ nhanh là mặc định, chạy được cả trên điện thoại. Công cụ tự đọc file .xlsx (giá trị ô, định dạng số và ngày, chữ đậm, màu nền, viền, ô gộp, độ rộng cột) rồi dàn trang và ghi chữ thật vào PDF.

| Tuỳ chọn | Lựa chọn | Mặc định |
|---|---|---|
| Khổ giấy | A4, Letter | A4 |
| Hướng giấy | Tự động, Dọc, Ngang | Tự động |
| Cột rộng hơn trang giấy | Thu nhỏ cho vừa, Chia sang trang sau | Thu nhỏ cho vừa |
| Kiểu số | 1.234,5 hoặc 1,234.5 | 1.234,5 |
| In đường lưới giữa các ô | Bật/tắt | Bật |
| Lặp lại dòng đầu tiên trên mỗi trang | Bật/tắt | Tắt |

Lề trang cố định khoảng 1 cm. Trình duyệt nhớ các lựa chọn cho lần sau.

**Hướng giấy Tự động** làm theo hướng giấy đã đặt trong file Excel nếu có. Nếu file không đặt, công cụ chọn khổ ngang khi tổng độ rộng các cột vượt chiều ngang trang dọc.

## Xuất Excel ra PDF không bị cắt cột

Hai lựa chọn ở mục **Cột rộng hơn trang giấy** quyết định kết quả:

- **Thu nhỏ cho vừa**: cả bảng được thu nhỏ đều để vừa chiều ngang trang. Không cột nào bị đẩy sang trang khác. Đổi lại, bảng càng nhiều cột thì chữ càng nhỏ, và công cụ không đặt mức thu nhỏ tối thiểu.
- **Chia sang trang sau**: giữ cỡ chữ thật, phần cột không vừa được in tiếp ở các trang sau. Thứ tự giống Excel: in hết chiều dọc của nhóm cột đầu rồi mới sang nhóm cột bên phải.

Cách làm cho bảng rộng vừa đẹp vừa dễ đọc:

1. Chọn **Hướng giấy Ngang** (hoặc Tự động) kèm **Thu nhỏ cho vừa**. Khổ ngang rộng thêm gần 9 cm nên chữ ít bị thu hơn.
2. Trong Excel, **ẩn các cột không cần gửi** như ghi chú nội bộ, cột tính trung gian. Dòng và cột ẩn không được in.
3. Nếu chỉ cần một phần bảng, **đặt vùng in (Print Area)** trong Excel rồi lưu lại. Công cụ ưu tiên vùng in của file, nếu không có mới dùng toàn bộ vùng có dữ liệu.
4. Mở PDF ở mức 100% để kiểm tra. Chữ vẫn quá nhỏ thì chuyển sang **Chia sang trang sau** và bật **Lặp lại dòng đầu tiên trên mỗi trang**.

### Lặp lại dòng tiêu đề trên mỗi trang

Nếu file đã đặt dòng tiêu đề in lặp lại (Print Titles) trong Excel, công cụ dùng thiết lập đó. Nếu chưa, đánh dấu **Lặp lại dòng đầu tiên trên mỗi trang** sẽ lặp dòng đầu của vùng in. Dòng tiêu đề cao quá nửa trang thì không được lặp. Các chỗ ngắt trang theo dòng mà bạn đặt thủ công trong Excel cũng được giữ.

## Chế độ nhanh hay chế độ chất lượng cao?

Chế độ chất lượng cao chạy LibreOffice, bộ phần mềm văn phòng mã nguồn mở, ngay trong trình duyệt và in được cả những thứ chế độ nhanh chưa hỗ trợ như biểu đồ, hình ảnh. Các tuỳ chọn khổ giấy, hướng, thu nhỏ ở trên **chỉ áp dụng cho chế độ nhanh**; LibreOffice dàn trang theo thiết lập trang in lưu trong file.

| | Chế độ nhanh | Chất lượng cao (LibreOffice) |
|---|---|---|
| Thiết bị | Máy tính và điện thoại | Chỉ máy tính, RAM từ 4 GB (nên 8 GB) |
| Lần đầu dùng | Chạy ngay | Tải khoảng 80 MB, khởi động 30–90 giây |
| File .xls (Excel 97–2003) | Không đọc được | Được |
| Biểu đồ, hình ảnh, hộp chữ | Chưa in | Có |
| Định dạng có điều kiện, đầu/chân trang | Chưa in | Có |
| Chọn khổ giấy, thu nhỏ, chia cột | Có | Theo thiết lập trong file |

Lần đầu dùng, khung **Trước khi bắt đầu** nêu dung lượng tải, yêu cầu RAM và thời gian khởi động; bấm **Bắt đầu** để chạy hoặc **Huỷ** để quay lại. Sau đó trình duyệt lưu LibreOffice lại, lần sau không phải tải nữa trừ khi bạn xoá dữ liệu trình duyệt. Kết quả hiện dòng "Chất lượng cao: … trang" kèm nút **Tải về** riêng.

Với file .xls, công cụ báo đây là định dạng cũ và hiện ngay nút **Chuyển bằng chế độ chất lượng cao (LibreOffice)**.

Chế độ này không dùng được trên điện thoại, máy tính bảng (kể cả iPad), máy dưới 4 GB RAM hoặc trình duyệt chưa hỗ trợ. Khi đó, thay cho nút chuyển, công cụ hiện một dòng ghi rõ lý do. Nếu lý do là trình duyệt, hãy thử Chrome, Edge hoặc Firefox bản mới.

## Chuyển Excel sang PDF trên điện thoại

Lưu file .xlsx về máy (ứng dụng Tệp trên iPhone, Tải xuống trên Android), mở [Excel sang PDF](/excel-sang-pdf) bằng Safari hoặc Chrome và chọn file. Bảng rộng thì chọn **Hướng giấy Ngang** và **Thu nhỏ cho vừa**, bấm **Tạo PDF** rồi **Tải về**. File .xls cần mở bằng ứng dụng Excel hoặc Google Trang tính, lưu lại dạng .xlsx rồi mới chuyển.

## Lỗi thường gặp và mẹo

### Báo file có mật khẩu hoặc bị mã hoá

Gỡ mật khẩu mở file trong Excel, lưu lại rồi thử lại.

### Chữ trong PDF hơi khác font Excel

Chế độ nhanh dùng font Nunito có đủ dấu tiếng Việt thay cho font của Excel, chữ có thể rộng hơn một chút nên công cụ thu nhỏ nhẹ cỡ chữ để bù. Số quá rộng so với ô cũng được thu nhỏ để không tràn. Cần giống bản gốc hơn, hãy thử chế độ chất lượng cao.

### Báo file quá lớn hoặc quá nhiều nội dung

Thường gặp với sheet dữ liệu thô rất nhiều dòng. Chọn bớt trang tính, đặt vùng in cho phần cần gửi, hoặc thử chế độ chất lượng cao.

### Chế độ chất lượng cao báo hết bộ nhớ

Đóng bớt tab, ứng dụng khác rồi bấm **Thử lại**, hoặc dùng kết quả chế độ nhanh.

## Sau khi có file PDF

Gộp bảng tính với hợp đồng, báo giá khác bằng [Ghép PDF](/ghep-pdf) (xem [cách ghép nhiều file PDF thành một](/huong-dan/cach-ghep-nhieu-file-pdf-thanh-mot)). Tài liệu Word đi kèm thì xem [cách chuyển Word sang PDF](/huong-dan/cach-chuyen-word-sang-pdf). Cần lấy bảng từ PDF ngược lại vào Excel, dùng [PDF sang Excel](/pdf-sang-excel).

## Về quyền riêng tư

Cả hai chế độ đều xử lý bảng tính ngay trong trình duyệt. Ở chế độ chất lượng cao, thứ được tải về là chương trình LibreOffice; file Excel của bạn không được gửi lên máy chủ.
