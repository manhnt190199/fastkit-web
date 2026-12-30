---
title: "Cách chèn logo, watermark vào ảnh và PDF | FastKit"
description: "Đóng dấu bản quyền, chèn logo vào nhiều ảnh cùng lúc và đóng chữ BẢN SAO, MẬT lên file PDF: chọn vị trí, độ mờ, lát chéo, làm được trên điện thoại."
h1: "Cách chèn logo, watermark vào ảnh và file PDF"
lead: "Bán hàng online sợ bị lấy ảnh, gửi bản sao giấy tờ hay báo giá mà muốn đánh dấu rõ nguồn gốc? Bài này hướng dẫn chèn logo, chữ bản quyền vào ảnh hàng loạt và đóng watermark lên PDF, kèm cách chọn vị trí, độ mờ cho từng mục đích."
tools: [watermark-image, watermark-pdf, remove-white-background]
published: "2026-12-25"
updated: "2026-12-25"
faq:
  - q: "Chèn watermark có chống được việc lấy cắp ảnh không?"
    a: "Không có cách nào chống sao chép tuyệt đối. Watermark giúp người xem biết ảnh của ai và khiến việc dùng lại tốn công hơn. Logo nhỏ ở góc dễ bị cắt bỏ; kiểu lát chéo khắp ảnh khó xoá hơn nhiều."
  - q: "Logo của tôi có nền trắng thì chèn vào có bị ô trắng không?"
    a: "Có, nền trắng của logo JPG sẽ hiện nguyên trên ảnh. Hãy tách nền logo thành PNG trong suốt trước bằng công cụ Tách nền chữ ký, con dấu, rồi dùng file PNG đó làm logo."
  - q: "Một lần chèn watermark được bao nhiêu ảnh?"
    a: "Tối đa 20 ảnh mỗi lần, cùng một kiểu watermark. Xong bạn tải từng ảnh hoặc tải tất cả trong một file .zip."
  - q: "Watermark trên PDF có xoá được không?"
    a: "Watermark được vẽ vào nội dung trang, không phải ghi chú có thể tắt đi. Tuy vậy người rành phần mềm chỉnh sửa PDF vẫn có thể gỡ, nên đừng coi watermark là biện pháp bảo mật duy nhất. Cần hạn chế mở file thì đặt thêm mật khẩu."
  - q: "Chữ tiếng Việt có dấu trong watermark có bị lỗi font không?"
    a: "Không. Cả hai công cụ dùng font Nunito có đủ dấu tiếng Việt. Với PDF, font được nhúng vào file nên chữ hiển thị đúng trên mọi máy."
---

## Watermark dùng để làm gì?

Watermark là chữ hoặc logo in mờ lên ảnh, lên trang tài liệu. Nó không làm ảnh "khoá" lại, nhưng cho người xem biết nguồn gốc và mục đích của file:

- **Shop online, nhiếp ảnh**: chèn logo hoặc "© Tên shop" lên ảnh sản phẩm, ảnh chụp để người khác khó lấy về đăng lại như của mình.
- **Gửi ảnh xem trước cho khách**: ảnh thiết kế, ảnh cưới chưa thanh toán thì đóng chữ lát chéo khắp ảnh.
- **Tài liệu PDF**: đóng "BẢN SAO", "MẬT", "BẢN NHÁP" hoặc logo công ty lên báo giá, hợp đồng nháp, catalogue.

FastKit có hai công cụ riêng: [Chèn watermark vào ảnh](/chen-watermark-anh) cho JPG, PNG… và [Chèn watermark PDF](/chen-watermark-pdf) cho file PDF. Nếu bạn cần đóng dấu lên ảnh CCCD trước khi gửi, bài [cách che thông tin ảnh CCCD khi gửi online](/huong-dan/cach-che-thong-tin-anh-cccd-khi-gui-online) có hướng dẫn riêng cho trường hợp đó.

## Chuẩn bị logo trước khi chèn

Logo đẹp nhất là **PNG nền trong suốt**: khi đặt lên ảnh, chỉ phần hình logo hiện ra. Logo JPG luôn có nền (thường là trắng), nên sẽ thành một ô chữ nhật trên ảnh.

Nếu bạn chỉ có logo trên nền trắng, mở [Tách nền chữ ký, con dấu](/tach-nen-chu-ky) để biến nền trắng thành trong suốt và tải về PNG. Cách chỉnh cho sạch viền có trong bài [cách tách nền chữ ký, con dấu](/huong-dan/cach-tach-nen-chu-ky-con-dau). Logo có nhiều màu nhạt gần trắng thì nên xin bản PNG gốc từ người thiết kế.

## Chèn logo vào ảnh hàng loạt

1. Mở [Chèn watermark vào ảnh](/chen-watermark-anh), chọn hoặc kéo thả ảnh. Tối đa 20 ảnh mỗi lần; công cụ nhận JPG, PNG, WebP, GIF, BMP, AVIF.
2. Ở **Loại watermark**, chọn **Logo (ảnh)**, rồi bấm vào khung **Chọn logo (PNG nền trong suốt là đẹp nhất)**. Logo có thể là PNG, JPG, WebP, SVG hoặc GIF. Chọn xong, công cụ hiện kích thước logo.
3. Chỉnh **Độ mờ đục** (mặc định 60%) và **Kích thước (so với chiều rộng ảnh)** (mặc định 30%). Vì tính theo phần trăm, logo luôn cân đối dù ảnh to hay nhỏ, ngang hay dọc.
4. Ở **Bố cục**, giữ **Một vị trí** rồi bấm một trong 9 ô ở lưới **Vị trí** (mặc định **Dưới phải**). Thanh **Cách mép** chỉnh khoảng cách tới mép ảnh.
5. Nhìn khung **Xem trước watermark trên ảnh đầu tiên**; mọi thay đổi hiện ngay.
6. Chọn **Định dạng đầu ra**: **Giữ nguyên** (mặc định), JPG, PNG hoặc WebP. Với JPG, WebP có thêm thanh **Chất lượng**.
7. Bấm **Chèn watermark**. Xong thì bấm **Tải về** ở từng ảnh hoặc **Tải tất cả (.zip)**. Tên ảnh có thêm đuôi `-watermark`.

Công cụ nhớ các tuỳ chọn như vị trí, độ mờ, kích thước cho lần sau; khi có lô ảnh mới, bạn chỉ cần chọn ảnh, chọn lại logo và bấm chèn.

## Đóng dấu bản quyền bằng chữ

Ở **Loại watermark**, chọn **Chữ** và gõ vào ô **Nội dung chữ**, ví dụ `© Shop Hoa Mai` hay số điện thoại, tối đa 200 ký tự. Nếu để trống, công cụ dùng chữ mẫu "© Tên của bạn", vì vậy nhớ nhập chữ của bạn trước khi bấm chèn.

- **Màu chữ** mặc định là trắng, kèm **Chữ đậm** và **Đổ bóng (dễ đọc trên nền sáng/tối)** đều bật. Bóng đổ giúp chữ trắng vẫn đọc được trên nền trời hay tường sáng.
- Muốn chữ phủ khắp ảnh, chọn **Lát chéo khắp ảnh**. Công cụ tự đặt **Góc xoay** −30° nếu đang là 0°, và cho chỉnh **Khoảng cách giữa các ô**.

| Mục đích | Gợi ý cài đặt |
|---|---|
| Ảnh sản phẩm đăng bán | Logo, Một vị trí, Dưới phải, độ mờ đục 60–80% |
| Ảnh gửi khách xem trước | Chữ, Lát chéo khắp ảnh, độ mờ đục 20–30% |
| Ảnh chụp cá nhân | Chữ "© Tên bạn" nhỏ ở góc, kích thước 15–20% |

## Chèn watermark vào file PDF

1. Mở [Chèn watermark PDF](/chen-watermark-pdf), chọn file PDF (tối đa 100 MB).
2. Ở **Loại watermark**, chọn **Chữ** hoặc **Ảnh / logo**.
   - Với **Chữ**: gõ **Nội dung chữ** (mặc định "BẢN SAO"), chỉnh **Cỡ chữ (pt)** (mặc định 60), **Màu chữ** (mặc định đỏ) và **Chữ đậm**.
   - Với **Ảnh / logo**: chọn ảnh PNG, JPG hoặc WebP, rồi chỉnh **Chiều rộng ảnh** theo phần trăm chiều rộng trang (mặc định 40%).
3. Ở **Vị trí**, chọn **Giữa trang**, **Chéo trang** (mặc định, góc tự tính theo tỉ lệ trang) hoặc **Lát kín trang** (lặp lại khắp trang).
4. Chỉnh **Độ đậm** (mặc định 25%). Với Giữa trang và Lát kín trang có thêm thanh **Góc xoay**.
5. Ở **Áp dụng cho**, giữ **Tất cả trang** hoặc chọn **Chọn trang** và gõ khoảng trang, ví dụ `1-3, 5` hay `8-`.
6. Kiểm tra khung xem trước bên cạnh. Đây là bản xem gần đúng; vị trí và cỡ chữ thật được tính lại khi lưu.
7. Bấm **Chèn watermark**, chờ xong rồi bấm **Tải về**. Dòng kết quả cho biết đã chèn vào bao nhiêu trang; file có thêm đuôi `-watermark`.

Chữ trong trang gốc vẫn giữ nguyên, bôi đen và tìm kiếm được như trước; watermark chỉ được vẽ thêm lên trên.

## Làm trên điện thoại

Cả hai công cụ chạy trong trình duyệt, dùng được trên iPhone và Android:

1. Lưu logo về máy trước (ứng dụng Tệp trên iPhone, Tải xuống trên Android).
2. Mở công cụ bằng Safari hoặc Chrome, chọn ảnh từ thư viện hoặc file PDF.
3. Chỉnh tuỳ chọn, xem khung xem trước, bấm **Chèn watermark** rồi tải về.

Với nhiều ảnh trên iPhone, file .zip tải về nằm trong ứng dụng Tệp; chạm vào để giải nén. Nếu công cụ ảnh báo ảnh không hợp lệ vì là HEIC, hãy đổi sang JPG bằng [HEIC sang JPG](/heic-sang-jpg) trước.

## Lỗi thường gặp và mẹo

**Watermark che mất chi tiết quan trọng.** Giảm độ mờ đục hoặc độ đậm, thu nhỏ kích thước, hoặc chuyển sang một vị trí ở góc ít chi tiết hơn.

**Logo hiện thành ô trắng.** Logo đang có nền. Tách nền thành PNG trong suốt như hướng dẫn ở trên.

**Logo bị mờ, vỡ hạt.** Logo gốc quá nhỏ so với kích thước bạn đặt. Dùng bản logo lớn hơn hoặc giảm **Kích thước**.

**Ảnh kết quả nặng hơn ảnh gốc.** Thường do chọn PNG cho ảnh chụp. Chọn JPG hoặc Giữ nguyên, sau đó có thể nén thêm bằng [Nén ảnh](/nen-anh).

**PDF báo có mật khẩu.** Gỡ mật khẩu bằng [Mở khoá PDF](/mo-khoa-pdf) nếu bạn biết mật khẩu, chèn watermark, rồi khoá lại bằng [Đặt mật khẩu PDF](/dat-mat-khau-pdf). Xem thêm [cách đặt mật khẩu file PDF](/huong-dan/cach-dat-mat-khau-file-pdf).

**Báo không tải được font tiếng Việt.** Watermark chữ trên PDF cần tải font lần đầu; kiểm tra kết nối mạng rồi bấm lại.

**PDF đã ký số.** Sau khi chèn watermark, file là bản mới nên chữ ký số gốc không còn xác thực được. Hãy chèn watermark trước rồi mới ký.

**Luôn giữ bản gốc.** Watermark trên ảnh được vẽ thẳng vào điểm ảnh, không gỡ ra được. Lưu riêng bản gốc không watermark để dùng về sau.

## Về quyền riêng tư

Ảnh, logo và file PDF được xử lý ngay trong trình duyệt trên máy bạn, không tải lên máy chủ. Ảnh lưu ra từ công cụ chèn watermark ảnh không còn thông tin EXIF như tên máy chụp hay vị trí GPS; muốn xoá EXIF mà không chèn watermark, dùng [Xoá thông tin EXIF](/xoa-exif-anh).
