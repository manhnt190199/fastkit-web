---
title: "Cách chuyển SVG sang PNG nét, nền trong suốt | FastKit"
description: "Đổi file SVG sang PNG đúng kích thước cần dùng: chọn chiều rộng, hệ số phóng hoặc DPI để in, giữ nền trong suốt hoặc tô màu nền, làm được trên điện thoại."
h1: "Cách chuyển file SVG sang PNG sắc nét, giữ nền trong suốt"
lead: "Logo, icon, sơ đồ dạng SVG không mở được trong Word, Zalo hay phần mềm in ấn? Bài này giải thích SVG khác PNG ở đâu, nên xuất ở kích thước nào cho slide, mạng xã hội hay bản in, cách giữ nền trong suốt và xử lý các lỗi hay gặp."
tools: [svg-to-png, image-to-svg, favicon-generator]
published: "2026-12-25"
updated: "2026-12-25"
faq:
  - q: "Chuyển SVG sang PNG có bị vỡ hình, mờ nét không?"
    a: "Không, nếu bạn chọn đủ kích thước ngay từ đầu. Công cụ vẽ hình vector trực tiếp ở kích thước bạn chọn nên nét luôn sắc. Ảnh chỉ mờ khi bạn xuất nhỏ rồi sau đó phóng to file PNG lên."
  - q: "Làm sao để PNG giữ nền trong suốt?"
    a: "Chọn định dạng PNG và để trống ô Tô nền. Phần không có hình trong SVG sẽ trong suốt. Nếu chọn JPG, nền luôn được tô bằng màu bạn chọn vì JPG không hỗ trợ trong suốt."
  - q: "Có chuyển nhiều file SVG cùng lúc được không?"
    a: "Công cụ xử lý từng file một. Sau khi tải ảnh về, bấm Chọn SVG khác để mở file tiếp theo; các tuỳ chọn kích thước, định dạng vẫn được giữ nguyên nên làm lần lượt khá nhanh."
  - q: "In ấn thì nên chọn DPI bao nhiêu?"
    a: "300 DPI là mức thường dùng cho bản in. Ở chế độ DPI, 96 DPI bằng đúng kích thước khai báo trong SVG; 300 DPI cho ảnh lớn gấp khoảng 3,1 lần mỗi chiều."
  - q: "Vì sao chữ trong SVG hiện sai font sau khi chuyển?"
    a: "SVG có thể chỉ ghi tên font mà không nhúng font. Nếu máy bạn không có font đó, trình duyệt dùng font thay thế. Hãy chuyển chữ thành đường nét (outline) trong phần mềm thiết kế trước khi xuất SVG."
---

## SVG và PNG khác nhau thế nào

**SVG** là ảnh vector: file lưu các lệnh vẽ như đường thẳng, đường cong, màu tô. Vì là "công thức vẽ" nên SVG phóng to bao nhiêu cũng nét, file thường rất nhẹ. Logo, icon, biểu đồ xuất từ Figma, Illustrator, Canva hay tải từ thư viện icon thường ở dạng này.

**PNG** là ảnh điểm ảnh (raster): file lưu màu của từng pixel ở một kích thước cố định. PNG hỗ trợ nền trong suốt và nén không mất dữ liệu, rất hợp cho logo, ảnh chụp màn hình.

Vì sao phải chuyển SVG sang PNG? Nhiều nơi không nhận SVG: ứng dụng nhắn tin, mạng xã hội, một số phiên bản Word và PowerPoint, phần mềm in ấn, form tải ảnh trên website. Đổi sang PNG là cách chắc chắn nhất để hình hiển thị đúng ở mọi nơi.

| | SVG | PNG |
| --- | --- | --- |
| Kiểu ảnh | Vector | Điểm ảnh |
| Phóng to | Luôn nét | Mờ, răng cưa nếu phóng quá kích thước gốc |
| Nền trong suốt | Có | Có |
| Mở được ở đâu | Trình duyệt, phần mềm thiết kế | Gần như mọi ứng dụng |

Điểm mấu chốt: khi đã thành PNG, ảnh có kích thước cố định. Vì vậy hãy **chọn kích thước xuất đủ lớn ngay từ đầu**, đừng xuất nhỏ rồi phóng to sau.

## Cách chuyển SVG sang PNG trên FastKit

Mở công cụ [SVG sang PNG](/svg-sang-png) bằng trình duyệt trên máy tính hoặc điện thoại:

1. Kéo thả file SVG vào khung **Thả file SVG vào đây**, hoặc bấm **Chọn file**. Mỗi lần mở một file.
2. Khung bên trái hiện ảnh xem trước trên nền ô caro (ô caro là phần trong suốt) và dòng **Kích thước khai báo trong SVG**.
3. Ở **Chọn kích thước theo**, chọn một trong ba cách: **Chiều rộng**, **Hệ số phóng** hoặc **DPI (in ấn)**. Dòng **Ảnh xuất** cho biết ngay kích thước pixel của ảnh sẽ tạo.
4. Ở **Định dạng**, chọn **PNG**. Có thêm JPG và WebP nếu cần.
5. Muốn giữ nền trong suốt thì để trống ô **Tô nền (mặc định giữ trong suốt)**. Muốn nền trắng hoặc màu khác, tích ô này rồi chọn **Màu nền**.
6. Bấm **Chuyển đổi**. Ảnh kết quả hiện kèm kích thước và dung lượng, bấm **Tải về** để lưu. File giữ tên gốc, đổi đuôi thành .png.
7. Cần chuyển file khác, bấm **Chọn SVG khác**. Các tuỳ chọn vừa chọn vẫn được giữ.

## Chọn kích thước: chiều rộng, hệ số phóng hay DPI

Ba chế độ đều dẫn tới cùng một việc là phóng SVG theo một tỉ lệ, chỉ khác cách bạn nhập. Chiều cao luôn tính theo đúng tỉ lệ của SVG.

| Chế độ | Bạn chọn | Dùng khi |
| --- | --- | --- |
| Chiều rộng | Số pixel chiều ngang, từ 1 đến 16384 | Biết chính xác kích thước cần, ví dụ ảnh đại diện, banner |
| Hệ số phóng | 1×, 2×, 3×, 4× hoặc 8× | Muốn ảnh nét trên màn hình độ phân giải cao |
| DPI (in ấn) | 72, 96, 150, 300 hoặc 600 | Chuẩn bị file để in |

Ví dụ với một logo SVG khai báo kích thước 200 × 100:

| Tuỳ chọn | Ảnh xuất |
| --- | --- |
| Chiều rộng 1024 px | 1024 × 512 px |
| Hệ số phóng 2× | 400 × 200 px |
| DPI 96 | 200 × 100 px (bằng kích thước khai báo) |
| DPI 300 | 625 × 313 px |

Ở chế độ DPI, 96 DPI tương ứng đúng kích thước khai báo trong SVG; số DPI càng cao, ảnh càng lớn theo tỉ lệ.

Một số file SVG không khai báo kích thước. Khi đó công cụ báo **SVG không khai báo kích thước — dùng mặc định 1024 px** và tính hệ số phóng, DPI dựa trên mức 1024 px này.

**Gợi ý nhanh:** dán vào slide, tài liệu Word thì chiều rộng khoảng 1000–2000 px là đủ nét. Đăng mạng xã hội, chọn theo kích thước nền tảng yêu cầu. In ấn, chọn 300 DPI hoặc tính chiều rộng theo khổ in.

## Giới hạn kích thước

Ảnh quá lớn có thể làm treo tab trình duyệt, nhất là trên điện thoại. Vì thế công cụ giới hạn cạnh dài tối đa 16384 px và tổng số điểm ảnh khoảng 50 megapixel. Nếu lựa chọn của bạn vượt mức này, dòng **Ảnh xuất** hiện thêm **Đã giảm để vừa giới hạn của trình duyệt** và ảnh được thu nhỏ vừa đủ.

Ví dụ SVG không khai báo kích thước (mặc định 1024 × 1024), chọn hệ số 8× lẽ ra là 8192 × 8192, vượt 50 megapixel nên được giảm còn 7071 × 7071 px. Kích thước này vẫn thừa cho hầu hết mục đích.

## Nền trong suốt, nền màu và chất lượng

- **PNG**: mặc định giữ nền trong suốt. PNG nén không mất dữ liệu nên không có thanh chất lượng.
- **JPG**: không hỗ trợ trong suốt, công cụ luôn tô nền bằng **Màu nền** (mặc định trắng). Có thanh **Chất lượng** từ 10% đến 100%; thấp hơn thì file nhỏ hơn.
- **WebP**: giữ được nền trong suốt như PNG, có thanh chất lượng như JPG, hợp để đăng web. Nếu trình duyệt không hỗ trợ xuất WebP, lựa chọn này bị tắt.

Logo có chữ màu trắng mà để nền trong suốt sẽ trông như "biến mất" khi xem trên nền trắng. Ảnh không hỏng, chỉ là không nhìn thấy. Nếu nơi bạn dán ảnh có nền sáng, hãy tô nền màu tối hoặc chọn logo phiên bản khác.

## Làm trên điện thoại

Công cụ chạy trong trình duyệt nên dùng được trên iPhone và Android, không cần cài ứng dụng. Khi chọn file, mở mục Tệp (iPhone) hoặc trình quản lý tệp (Android) để lấy file SVG đã tải về.

Ảnh PNG tải về trên iPhone nằm trong ứng dụng **Tệp**, mục Tải về. Muốn đưa vào thư viện ảnh, mở file rồi dùng nút chia sẻ để lưu hình. Trên Android, ảnh nằm trong thư mục Download.

Với điện thoại cũ, ít RAM, nên chọn kích thước vừa phải. Ảnh hàng chục megapixel có thể khiến trình duyệt chạy chậm.

## Lỗi thường gặp

**Ảnh PNG bị mờ.** Bạn đã xuất nhỏ rồi phóng to ở nơi khác. Quay lại công cụ, chọn chiều rộng lớn hơn hoặc hệ số 2×, 3×.

**Mất hình ảnh bên trong SVG.** Vì lý do an toàn, SVG chỉ được mở như một ảnh: mã script bên trong không chạy và công cụ không tải gì từ mạng. Nếu SVG gọi ảnh hoặc font từ một đường dẫn bên ngoài, phần đó sẽ không hiện. Hãy nhúng ảnh vào SVG trong phần mềm thiết kế rồi xuất lại.

**Chữ sai font.** SVG chỉ ghi tên font mà máy bạn không có. Chuyển chữ thành outline trước khi xuất SVG.

**Báo lỗi không mở được file.** File có thể không phải SVG thật (đổi đuôi từ định dạng khác) hoặc bị hỏng. Thử mở file bằng trình duyệt; nếu trình duyệt cũng không hiển thị, cần xuất lại SVG từ phần mềm gốc.

**Cần làm ngược lại, từ ảnh sang SVG.** Dùng [Ảnh sang SVG](/anh-sang-svg). Cần icon cho website, dùng [Tạo favicon](/tao-favicon); cần icon cho Windows, xem [cách đổi icon ứng dụng trên Windows](/huong-dan/cach-doi-icon-ung-dung-tren-windows). File PNG còn nặng so với yêu cầu, đưa qua [Nén ảnh](/nen-anh).

## Về quyền riêng tư

File SVG được vẽ thành ảnh ngay trong trình duyệt trên máy bạn, không tải lên máy chủ. Bạn có thể chuyển logo, bản thiết kế chưa công bố mà không lo lộ ra ngoài.
