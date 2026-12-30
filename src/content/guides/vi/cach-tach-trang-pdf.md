---
title: "Cách tách trang PDF, lấy riêng trang cần | FastKit"
description: "Tách trang PDF theo khoảng, mỗi trang một file hoặc cứ N trang một file; xoá trang thừa, lấy trang chẵn lẻ. Kèm cú pháp nhập trang và cách xử lý lỗi."
h1: "Cách tách trang PDF thành file riêng hoặc lấy ra vài trang"
lead: "Cần gửi riêng trang chữ ký của hợp đồng, chia bảng lương thành file của từng người hay bỏ trang trắng trong bản scan? Bài này giúp bạn chọn đúng công cụ và nhập trang chính xác ngay lần đầu."
tools: [split-pdf, delete-pages-pdf, reorder-pdf, odd-even-pdf]
published: "2026-12-11"
updated: "2026-12-11"
faq:
  - q: "Tách trang có làm giảm chất lượng hay mất chữ không?"
    a: "Không. Các trang được chép nguyên trạng sang file mới, chữ vẫn bôi đen và tìm kiếm được, ảnh giữ nguyên độ nét."
  - q: "Muốn lấy trang 1 đến 3 và trang 7 vào chung một file thì nhập thế nào?"
    a: "Chọn Theo khoảng trang, nhập 1-3, 7 rồi đánh dấu ô Gộp tất cả khoảng đã chọn thành một file PDF. Nếu không đánh dấu, bạn sẽ nhận hai file: một file trang 1–3 và một file trang 7."
  - q: "Tách ra nhiều file thì tải về thế nào trên điện thoại?"
    a: "Bấm Tải tất cả (.zip) để nhận một file nén, hoặc tải riêng từng file trong danh sách. Trên iPhone, chạm vào file .zip trong ứng dụng Tệp để giải nén; trên Android, phần lớn ứng dụng quản lý tệp cũng giải nén được."
  - q: "Tách trang có giữ được mục lục (bookmark) không?"
    a: "Nội dung từng trang được giữ nguyên, nhưng mục lục và biểu mẫu điền được của file gốc có thể không còn hoạt động trong file mới."
  - q: "File PDF gốc có bị thay đổi không?"
    a: "Không. Công cụ luôn tạo file mới để bạn tải về, file gốc trên máy giữ nguyên."
---

## Tách, xoá hay sắp xếp: chọn đúng công cụ trước

"Tách trang PDF" có thể mang nhiều nghĩa. Có người muốn lấy ra hai trang, có người muốn chia file thành mười phần, có người chỉ muốn bỏ một trang trắng. Chọn đúng công cụ giúp bạn khỏi phải gõ danh sách trang dài dòng.

| Bạn muốn | Công cụ | Cách làm |
|---|---|---|
| Lấy vài trang ra thành một file mới | [Tách PDF](/tach-pdf) | **Theo khoảng trang**, đánh dấu ô gộp |
| Chia file thành vài phần theo nội dung | [Tách PDF](/tach-pdf) | **Theo khoảng trang**, không đánh dấu ô gộp |
| Chia đều, ví dụ mỗi người 2 trang | [Tách PDF](/tach-pdf) | **Cứ N trang một file** |
| Mỗi trang thành một file riêng | [Tách PDF](/tach-pdf) | **Mỗi trang một file** |
| Bỏ vài trang, giữ phần còn lại | [Xoá trang PDF](/xoa-trang-pdf) | Bấm chọn trang cần bỏ |
| Đổi vị trí trang | [Sắp xếp trang PDF](/sap-xep-trang-pdf) | Kéo thả ảnh thu nhỏ |
| Lấy riêng trang lẻ hoặc trang chẵn | [Tách trang chẵn lẻ PDF](/tach-trang-chan-le) | Chọn chế độ lẻ, chẵn |

Quy tắc đơn giản: số trang cần giữ ít thì dùng Tách PDF; số trang cần bỏ ít thì dùng Xoá trang PDF.

## Cách tách PDF theo khoảng trang

1. Mở [Tách PDF](/tach-pdf), bấm **Chọn file** hoặc kéo thả file PDF. Ảnh thu nhỏ các trang hiện dần bên dưới, mỗi ảnh có số trang.
2. Ở mục **Cách tách**, chọn **Theo khoảng trang**.
3. Gõ vào ô **Khoảng trang**, ví dụ `1-3, 5, 8-10`. Các trang được chọn có viền màu và dấu ✓ trong lưới xem trước.
4. Quyết định có đánh dấu ô **Gộp tất cả khoảng đã chọn thành một file PDF** hay không.
5. Kiểm tra dòng "Sẽ tạo … file PDF", rồi bấm **Tách PDF**.
6. Nếu chỉ có một file, bấm **Tải về**. Nếu có nhiều file, bấm **Tải tất cả (.zip)** hoặc tải riêng từng file.

### Cú pháp nhập trang

- Dấu phẩy để phân cách: `2, 4, 6`.
- Dấu gạch nối cho một khoảng: `5-9`.
- Bỏ số cuối nghĩa là đến hết file: `7-` là từ trang 7 đến trang cuối.
- Bỏ số đầu nghĩa là từ trang 1: `-4` là trang 1 đến 4.

Khi gộp các khoảng thành một file, trang được xếp theo đúng thứ tự bạn gõ. Nhập `5, 1-3` thì trang 5 đứng đầu file mới. Đây cũng là cách nhanh để vừa trích vừa đổi thứ tự vài trang.

Nếu nhập sai, công cụ chỉ ra ngay phần chưa hợp lệ: số trang vượt quá số trang của file, hoặc khoảng bị ngược như `9-5`.

### Tên file kết quả

Mỗi file mang tên file gốc kèm số trang, ví dụ `hop-dong-trang-1-3.pdf`. Nhờ vậy, khi tách thành nhiều file bạn vẫn biết file nào chứa phần nào. File .zip có đuôi "-da-tach".

## Chia đều file theo số trang

Chế độ **Cứ N trang một file** hợp với tài liệu có cấu trúc lặp lại:

- Bảng lương in chung, mỗi người 1 trang: N = 1 (hoặc chọn **Mỗi trang một file**).
- Tập bài kiểm tra scan, mỗi bài 2 mặt: N = 2.
- Giáo trình muốn chia mỗi phần 20 trang để đọc trên điện thoại: N = 20.

Nhập số vào ô **Số trang mỗi file**. Nếu tổng số trang không chia hết, file cuối cùng sẽ ít trang hơn. Ví dụ file 25 trang, N = 10 cho ra ba file: 10, 10 và 5 trang.

Tách ra nhiều file, danh sách trên màn hình hiện tối đa 30 file; các file còn lại vẫn nằm đủ trong file .zip.

## Xoá trang thay vì tách

Khi chỉ cần bỏ trang trắng, trang bìa hay một phụ lục nội bộ, [Xoá trang PDF](/xoa-trang-pdf) nhanh hơn:

1. Chọn file, ảnh thu nhỏ các trang hiện ra.
2. Bấm vào trang cần bỏ, trang đó mờ đi và có dấu ✕ đỏ. Bấm lại để bỏ chọn.
3. Với file dài, gõ vào ô **Hoặc nhập trang cần xoá** (ví dụ `2, 5-7`) rồi bấm **Đánh dấu**.
4. Kiểm tra dòng "Sẽ xoá … trang, còn lại … trang", bấm **Xoá trang đã chọn**, rồi **Tải về**.

Công cụ không cho xoá hết tất cả trang; file kết quả phải còn ít nhất một trang. Nếu đánh dấu nhầm nhiều trang, bấm **Bỏ đánh dấu tất cả**.

Nếu vừa muốn bỏ trang vừa muốn đổi thứ tự, dùng [Sắp xếp trang PDF](/sap-xep-trang-pdf): kéo tay nắm ở góc trang hoặc dùng nút mũi tên, bấm biểu tượng thùng rác để bỏ trang, rồi bấm **Lưu PDF mới**. Lỡ tay thì có nút **Khôi phục thứ tự gốc**.

## Tách trang chẵn lẻ để in hai mặt

Máy in văn phòng không có in hai mặt tự động? [Tách trang chẵn lẻ PDF](/tach-trang-chan-le) giúp bạn in thủ công:

1. Chọn **Lấy trang lẻ (1, 3, 5…)**, bấm **Tạo PDF**, tải về và in file này.
2. Lấy xấp giấy vừa in, lật lại và đặt vào khay.
3. Quay lại công cụ, chọn **Lấy trang chẵn (2, 4, 6…)** hoặc **Trang chẵn, thứ tự ngược** tuỳ máy in nhả giấy úp hay ngửa, rồi in file thứ hai.

Nên in thử hai, ba tờ đầu để biết máy của bạn cần kiểu nào. Nếu tài liệu có số trang lẻ, mặt sau tờ cuối để trống, nhớ vẫn đặt tờ đó vào xấp khi in lượt hai.

Công cụ này còn có chế độ **Xen kẽ 2 file scan (mặt trước + mặt sau)** cho máy scan chỉ quét một mặt, và **Đảo ngược toàn bộ thứ tự** khi file scan bị ngược trang.

## Tách trang trên điện thoại

Cả bốn công cụ đều chạy trên trình duyệt điện thoại. Vài lưu ý:

- Lưu file PDF vào máy trước (ứng dụng Tệp trên iPhone, Tải xuống trên Android), rồi bấm **Chọn file**.
- Ô nhập khoảng trang dùng bàn phím chữ, bạn gõ được cả dấu phẩy và gạch nối.
- Với file rất dài, ảnh thu nhỏ hiện dần nên cần chờ một chút; bạn vẫn có thể nhập khoảng trang mà không cần đợi hết.

## Lỗi thường gặp

- **Báo file có mật khẩu**: công cụ không đọc được file khoá bằng mật khẩu mở. Nếu bạn biết mật khẩu, gỡ bằng [Mở khoá PDF](/mo-khoa-pdf) trước.
- **Nút Tách PDF không bấm được**: ô khoảng trang còn trống hoặc có phần nhập sai. Xem dòng cảnh báo màu vàng ngay dưới ô nhập.
- **File tách ra vẫn nặng**: các trang giữ nguyên ảnh và font gốc. Nếu cần nhỏ hơn, xem [cách giảm dung lượng file PDF](/huong-dan/cach-giam-dung-luong-file-pdf).
- **Muốn gộp lại các phần đã tách**: dùng [Ghép PDF](/ghep-pdf), hướng dẫn chi tiết ở bài [cách ghép nhiều file PDF thành một](/huong-dan/cach-ghep-nhieu-file-pdf-thanh-mot).

## Cách khác để tách trang

- **In ra PDF**: trong hộp thoại in của trình duyệt hay trình đọc PDF, chọn máy in lưu thành PDF và nhập trang cần in. Cách này tiện khi chỉ cần một khoảng trang, nhưng một số trình đọc sẽ in lại trang thay vì chép nguyên trạng.
- **macOS**: trong ứng dụng Xem trước, kéo ảnh thu nhỏ của trang ra màn hình nền để tạo file chỉ chứa trang đó.

## Về quyền riêng tư

Mọi thao tác tách, xoá, sắp xếp đều chạy trong trình duyệt trên máy bạn; file không được tải lên máy chủ. Điều này hữu ích khi bạn tách bảng lương hay hồ sơ có thông tin cá nhân của nhiều người.
