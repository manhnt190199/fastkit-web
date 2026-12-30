---
title: "Cách chuyển ảnh HEIC sang JPG từ iPhone | FastKit"
description: "Ảnh iPhone đuôi .HEIC không mở được trên Windows hay web? Cách đổi hàng loạt sang JPG, chọn chất lượng, giảm dung lượng và cài iPhone chụp thẳng ra JPG."
h1: "Cách chuyển ảnh HEIC sang JPG, mở ảnh iPhone trên mọi máy"
lead: "Dành cho người dùng iPhone hay người nhận ảnh từ iPhone mà máy tính báo không mở được file .HEIC, hoặc web nộp hồ sơ không nhận. Bạn sẽ đổi được cả loạt ảnh sang JPG, chọn mức chất lượng hợp lý và biết cách để lần sau không gặp lại."
tools: [heic-to-jpg, compress-image, remove-exif]
published: "2026-12-11"
updated: "2026-12-11"
faq:
  - q: "Chuyển HEIC sang JPG có làm giảm chất lượng ảnh không?"
    a: "Ảnh JPG giữ nguyên số điểm ảnh của ảnh gốc. Ở mức chất lượng 90% mặc định, mắt thường gần như không thấy khác biệt. File JPG thường nặng hơn file HEIC gốc vì JPG nén kém hiệu quả hơn, đó là điều bình thường."
  - q: "Làm sao để iPhone chụp ảnh JPG thay vì HEIC?"
    a: "Vào Cài đặt → Camera → Định dạng, chọn Tương thích nhất. Từ đó ảnh mới sẽ lưu dạng JPG; ảnh cũ vẫn là HEIC và cần chuyển đổi nếu muốn dùng ở nơi không hỗ trợ."
  - q: "Vì sao Windows không mở được ảnh HEIC?"
    a: "Windows không phải lúc nào cũng có sẵn bộ giải mã HEIF. Ứng dụng Ảnh có thể yêu cầu cài thêm tiện ích từ Microsoft Store. Nếu chỉ cần xem hoặc gửi vài ảnh, chuyển sang JPG thường nhanh hơn."
  - q: "Ảnh JPG sau khi chuyển còn lưu vị trí chụp không?"
    a: "Ảnh JPG do công cụ HEIC sang JPG tạo ra không mang theo thông tin vị trí của ảnh gốc. Với ảnh JPG có sẵn từ điện thoại, bạn có thể kiểm tra và xoá bằng công cụ Xoá thông tin EXIF."
  - q: "Có chuyển HEIC sang PNG được không?"
    a: "Được. Chọn đầu ra PNG trong cùng công cụ, hoặc mở trang HEIC sang PNG. PNG không mất dữ liệu nhưng nặng hơn JPG nhiều lần, chỉ nên dùng khi thật sự cần."
---

## HEIC là gì và vì sao hay gây rắc rối

HEIC (còn gọi là HEIF) là định dạng ảnh iPhone dùng mặc định khi cài đặt Camera ở chế độ **Hiệu quả cao**. Ưu điểm của nó là ảnh nhỏ hơn JPG ở cùng chất lượng, giúp iPhone tiết kiệm bộ nhớ.

Vấn đề nằm ở phía người nhận. Nhiều máy tính Windows chưa có bộ giải mã HEIC, một số phần mềm cũ và nhiều trang web nộp hồ sơ chỉ nhận JPG hoặc PNG. Kết quả là ảnh chép từ iPhone sang máy tính không xem được, hoặc form báo “định dạng không hợp lệ”.

Chuyển sang JPG giải quyết gần như mọi trường hợp, vì JPG là định dạng ảnh được hỗ trợ rộng rãi nhất.

## Cách chuyển HEIC sang JPG trên FastKit

Mở công cụ [HEIC sang JPG](/heic-sang-jpg) trên máy tính hoặc ngay trên điện thoại:

1. Kéo thả các file .HEIC vào khung, hoặc bấm để chọn. Mỗi lần tối đa 20 ảnh.
2. Ở **Định dạng đầu ra**, giữ **JPG**.
3. Thanh **Chất lượng** mặc định 90%. Giữ nguyên nếu chỉ cần ảnh xem rõ; hạ xuống nếu muốn file nhẹ hơn (xem bảng bên dưới).
4. Bấm **Chuyển sang JPG** và chờ thanh tiến độ chạy qua từng ảnh.
5. Tải từng ảnh, hoặc bấm **Tải tất cả (.zip)** để lấy cả loạt.

Tên file được giữ nguyên, chỉ đổi đuôi: `IMG_0123.HEIC` thành `IMG_0123.jpg`. Ảnh chụp dọc vẫn đứng đúng chiều, không bị xoay ngang.

### Vì sao ảnh đầu tiên chạy chậm hơn

Safari trên iPhone và Mac tự đọc được HEIC. Chrome, Edge, Firefox thì chưa, nên lần đầu dùng, trang sẽ tải một bộ giải mã khoảng 3 MB. Bộ giải mã chỉ tải một lần; việc giải mã ảnh vẫn chạy trên máy bạn. Các ảnh sau sẽ nhanh hơn ảnh đầu tiên.

## Chọn JPG hay PNG, chất lượng bao nhiêu

| Mục đích | Định dạng | Chất lượng gợi ý |
| --- | --- | --- |
| Lưu trữ, in ảnh, gửi người thân | JPG | 90% (mặc định) |
| Gửi qua email, Zalo, đăng mạng xã hội | JPG | 80–85% |
| Nộp hồ sơ online có giới hạn dung lượng | JPG | 80%, sau đó nén thêm nếu cần |
| Cần chỉnh sửa nhiều lần, không muốn mất chi tiết | PNG | (không áp dụng) |

Giữa 75% và 85% mắt thường rất khó phân biệt, còn dung lượng giảm rõ rệt. PNG không có thanh chất lượng và thường nặng hơn JPG nhiều lần. Nếu bạn chủ yếu cần PNG, trang [HEIC sang PNG](/heic-sang-png) đã chọn sẵn đầu ra này.

## Chuyển ngay trên iPhone

Không cần chép ảnh sang máy tính. Trên iPhone:

1. Mở công cụ bằng Safari.
2. Bấm vào khung chọn file. Nếu ảnh nằm trong ứng dụng **Ảnh**, chọn từ **Thư viện ảnh**; nếu đã lưu trong **Tệp**, chọn **Chọn tệp**.
3. Chuyển đổi rồi tải về. File JPG nằm trong **Tệp → Tải về**, từ đó chia sẻ sang Zalo, email hay lưu vào Ảnh.

Khi chọn ảnh để tải lên trang web, iOS đôi khi tự chuyển ảnh sang JPG. Nếu công cụ báo file không phải HEIC, có thể ảnh bạn chọn đã là JPG và dùng được luôn.

### Cài iPhone để lần sau không phải chuyển

- **Chụp thẳng ra JPG**: Cài đặt → Camera → Định dạng → **Tương thích nhất**. Đổi lại, ảnh sẽ chiếm nhiều bộ nhớ hơn so với **Hiệu quả cao**.
- **Tự chuyển khi chép ảnh qua cáp**: trong Cài đặt → Ảnh, phần cuối có mục chuyển ảnh sang máy Mac hoặc PC. Chọn **Tự động** để iPhone đổi sang định dạng tương thích khi chép sang máy tính.

Nếu bạn quan tâm dung lượng lưu trữ trên iPhone, cứ giữ **Hiệu quả cao** và chỉ chuyển những ảnh cần gửi đi.

## Sau khi chuyển: ảnh vẫn nặng thì làm gì

Ảnh iPhone có độ phân giải cao, nên file JPG chất lượng 90% thường vẫn nặng vài MB. Muốn gửi nhanh hoặc tải lên form có giới hạn, đưa tiếp ảnh JPG vào [Nén ảnh](/nen-anh):

- Chọn **Giới hạn cạnh dài** **1920 px**: cách giảm dung lượng hiệu quả nhất, ảnh vẫn đủ nét để xem trên điện thoại, máy tính.
- Chọn **Mức nén** **Cân bằng · 80%**.
- Bấm **Nén ảnh** và xem dung lượng trước → sau của từng ảnh.

Lưu ý: Nén ảnh không nhận HEIC, nên luôn chuyển sang JPG trước. Nếu đích đến là cổng nộp hồ sơ, xem hướng dẫn chi tiết [cách nén ảnh dưới 1MB để nộp hồ sơ](/huong-dan/cach-nen-anh-duoi-1mb-nop-ho-so).

## Thông tin vị trí trong ảnh

Ảnh chụp bằng điện thoại thường kèm thông tin EXIF: ngày giờ, đời máy và có thể cả toạ độ GPS nơi chụp. Ảnh JPG do công cụ HEIC sang JPG tạo ra không chép lại những thông tin này, nên bạn yên tâm khi gửi cho người lạ.

Với ảnh JPG có sẵn (ví dụ khi iPhone đã đặt **Tương thích nhất**), hãy kiểm tra bằng [Xoá thông tin EXIF](/xoa-exif-anh). Công cụ liệt kê những gì tìm thấy trong ảnh, như vị trí GPS, máy chụp, ngày chụp, rồi xoá khi bạn bấm **Xoá thông tin**. Chế độ **Giữ hướng xoay** không mã hoá lại ảnh nên chất lượng giữ nguyên. Công cụ này nhận JPG, PNG, WebP, không nhận HEIC.

## Lỗi thường gặp

**Công cụ báo file không đúng định dạng.** Công cụ nhận diện ảnh theo nội dung file chứ không theo đuôi tên. Có thể file đã là JPG nhưng mang đuôi .HEIC; thử mở bằng trình xem ảnh trên máy, nếu xem được bình thường thì dùng luôn, không cần chuyển.

**Trình duyệt chậm hoặc đứng khi chuyển nhiều ảnh trên điện thoại.** Ảnh HEIC độ phân giải cao tốn bộ nhớ khi giải mã. Chia nhỏ, mỗi lượt 5–10 ảnh, và đóng bớt tab khác.

**Ảnh đầu tiên mất vài giây.** Bình thường nếu bạn dùng Chrome, Edge hoặc Firefox: trang đang tải bộ giải mã HEIC lần đầu.

## Các cách khác

Trên Mac, ứng dụng Xem trước (Preview) mở được HEIC và xuất sang JPG. Trên Windows, sau khi cài tiện ích HEIF phù hợp, ứng dụng Ảnh có thể mở và lưu lại dưới định dạng khác. Các cách này phù hợp khi bạn chỉ có vài ảnh và đã quen phần mềm; FastKit tiện khi cần chuyển hàng loạt, không cài đặt gì và dùng được ngay trên điện thoại.

## Về quyền riêng tư

Ảnh được giải mã và chuyển đổi ngay trong trình duyệt trên máy bạn, không tải lên máy chủ. Bộ giải mã HEIC tải về từ chính trang web chỉ là phần mềm xử lý, không gửi ảnh đi đâu.
