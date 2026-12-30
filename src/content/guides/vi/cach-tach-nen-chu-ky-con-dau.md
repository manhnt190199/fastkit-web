---
title: "Cách tách nền chữ ký, con dấu thành PNG trong suốt | FastKit"
description: "Chụp chữ ký hoặc con dấu trên giấy trắng, tách nền thành PNG trong suốt để chèn vào Word, PDF. Cách chụp, chỉnh ngưỡng, đổi màu mực và sửa lỗi vệt xám."
h1: "Cách tách nền chữ ký, con dấu thành ảnh PNG nền trong suốt"
lead: "Dành cho người cần chèn chữ ký tay hoặc hình con dấu vào đơn từ, biên nhận, file PDF mà không phải in ra rồi scan lại. Chỉ cần một ảnh chụp bằng điện thoại và vài phút chỉnh."
tools: [remove-white-background, sign-pdf, crop-image]
published: "2026-12-11"
updated: "2026-12-11"
faq:
  - q: "Chữ ký tách nền có giá trị pháp lý như chữ ký số không?"
    a: "Không. Đây là hình ảnh chữ ký, tương đương ký tay rồi scan. Những thủ tục yêu cầu chữ ký số (thuế, hải quan, hợp đồng điện tử có xác thực) phải dùng chứng thư số của nhà cung cấp được cấp phép."
  - q: "Vì sao chữ ký sau khi tách bị đứt nét?"
    a: "Ngưỡng tách nền đang quá thấp nên những đoạn mực nhạt bị coi là giấy. Kéo Ngưỡng tách nền sang phải một chút hoặc giảm Độ mềm mép nét. Lần sau, ký bằng bút mực đậm hơn."
  - q: "Con dấu đỏ tách xong bị nhạt hoặc mất góc thì làm sao?"
    a: "Phần mực dấu bị nhạt có độ sáng gần với giấy nên dễ bị xoá. Tăng ngưỡng tách nền, giữ màu mực ở Giữ màu gốc hoặc chọn Đỏ, và chụp lại dấu ở nơi đủ sáng để màu mực rõ hơn."
  - q: "Có dùng được ảnh HEIC chụp từ iPhone không?"
    a: "Công cụ tách nền nhận cả HEIC. Kết quả luôn là file PNG, nên bạn dùng tiếp ở công cụ ký PDF hay Word mà không phải đổi định dạng."
---

## Khi nào cần tách nền chữ ký, con dấu

Ảnh chụp chữ ký luôn kèm theo nền giấy: hơi xám, có bóng, có khi lộ cả mép bàn. Chèn thẳng ảnh đó vào văn bản sẽ thấy một khối chữ nhật xám đè lên chữ. Tách nền biến phần giấy thành trong suốt, chỉ giữ nét mực, nên chữ ký nằm tự nhiên trên dòng "Người làm đơn" hay chồng lên tên in sẵn.

Những tình huống hay gặp: ký đơn xin nghỉ phép, biên nhận, giấy xác nhận gửi qua email; chèn chữ ký vào mẫu Word; đặt hình con dấu đã được phép sử dụng lên bản nháp để trình duyệt. Chỉ dùng chữ ký và con dấu của chính bạn, hoặc khi được người có thẩm quyền cho phép.

## Bước 1: Ký và chụp sao cho dễ tách

Chất lượng ảnh chụp quyết định 80% kết quả. Công cụ tách theo độ sáng: điểm nào sáng (giấy) thành trong suốt, điểm nào tối (mực) được giữ lại. Vì vậy cần giấy càng trắng, mực càng đậm càng tốt.

- Ký bằng bút bi hoặc bút dạ mực đen, xanh đậm trên giấy trắng trơn, không dùng giấy kẻ ô, vì dòng kẻ cũng là nét tối và sẽ bị giữ lại.
- Ký to hơn bình thường một chút để nét không bị vỡ khi thu nhỏ.
- Chụp thẳng góc từ trên xuống, ở nơi có ánh sáng ban ngày đều. Tránh bóng tay và bóng điện thoại đổ lên giấy.
- Với con dấu, đóng lên giấy trắng mới, ấn đều tay. Dấu bị mờ một góc thì đóng lại, đừng hy vọng phần mềm cứu được.

## Bước 2: Cắt bớt phần thừa (khi ảnh có nhiều thứ khác)

Nếu ảnh chụp lẫn mép bàn, tay hay vài dòng chữ khác, hãy cắt gọn trước bằng [Cắt ảnh](/cat-anh). Chọn tỉ lệ **Tự do**, kéo khung bao quanh chữ ký, bấm **Cắt ảnh** rồi tải về. Ảnh bị xoay ngang thì dùng **Xoay trái** hoặc **Xoay phải** trước khi cắt.

Bước này giúp phần tự cân bằng sáng đo đúng giấy và mực, không bị nhiễu bởi vật thể tối ở mép ảnh. Nếu ảnh chỉ có tờ giấy với chữ ký, bạn bỏ qua bước này, vì công cụ tách nền đã có sẵn tuỳ chọn cắt sát.

## Bước 3: Tách nền trên FastKit

Mở [Tách nền chữ ký, con dấu](/tach-nen-chu-ky) và làm theo thứ tự:

1. Thả ảnh vào khung **Thả ảnh chụp/scan chữ ký hoặc con dấu trên giấy trắng**. Nhận JPG, PNG, WebP, BMP, AVIF và HEIC.
2. Xem bản xem trước trên nền **Ô caro**: vùng caro là trong suốt. Đổi **Nền xem trước** sang **Tối** để soi kỹ những vệt xám còn sót, vì vệt xám rất khó thấy trên nền trắng.
3. Giữ ô **Tự cân bằng sáng** được bật (mặc định). Tuỳ chọn này kéo giấy ngả xám về trắng và mực về đậm trước khi tách, rất hữu ích với ảnh chụp trong nhà.
4. Chỉnh **Ngưỡng tách nền** (mặc định 200). Mọi điểm sáng hơn ngưỡng sẽ thành trong suốt: hạ ngưỡng xuống thì xoá được cả vệt giấy xám, nâng ngưỡng lên thì giữ lại được nét mực nhạt. Kéo từng chút và nhìn bản xem trước để tìm điểm cân bằng.
5. Chỉnh **Độ mềm mép nét** (mặc định 40): cao hơn cho mép nét mềm, không răng cưa; thấp hơn cho nét gọn, sắc.
6. Chọn **Màu mực** nếu cần: **Giữ màu gốc**, **Đen**, **Xanh**, **Đỏ** hoặc **Màu khác**.
7. Giữ **Cắt sát chữ ký** để bỏ giấy thừa, chỉnh **Lề quanh chữ ký** (0–20%, mặc định 4%).
8. Bấm **Tạo PNG nền trong suốt** và tải file về.

## Chọn thông số theo tình huống

| Tình huống | Gợi ý chỉnh |
| --- | --- |
| Ảnh chụp tối, giấy ngả xám | Bật Tự cân bằng sáng; còn vệt xám thì hạ ngưỡng từng chút |
| Bút bi mực nhạt, nét mảnh | Nâng ngưỡng, giảm Độ mềm mép nét |
| Muốn chữ ký xanh như ký tay | Màu mực Xanh |
| Con dấu đỏ | Giữ màu gốc hoặc Đỏ, tránh đổi sang màu khác |
| Ảnh scan sạch, nền trắng tinh | Có thể tắt Tự cân bằng sáng, giữ ngưỡng mặc định |

Khi đổi màu mực, toàn bộ nét được tô một màu nhưng vẫn giữ độ đậm nhạt ở mép. Với chữ ký có cả mực xanh và một vết bút đen, chọn một màu sẽ làm chúng đồng nhất. Nếu muốn giữ nguyên sự khác biệt, chọn **Giữ màu gốc**.

## Bước 4: Dùng chữ ký đã tách nền

**Chèn vào file PDF.** Mở [Ký tên vào PDF](/ky-ten-pdf), chọn file, ở mục **Cách tạo chữ ký** chọn **Tải ảnh lên** rồi chọn file PNG vừa tạo. Bấm **Dùng chữ ký này**, bấm vào vị trí trên trang để đặt, kéo chấm tròn ở góc để đổi cỡ. Cuối cùng bấm **Lưu PDF đã ký**. Hướng dẫn chi tiết có ở bài [cách ký tên vào file PDF](/huong-dan/cach-ky-ten-vao-file-pdf).

Công cụ ký PDF cũng có thanh **Ngưỡng xoá nền trắng** riêng, nhưng chỉ có một thanh chỉnh và chỉ nhận PNG, JPG, WebP. Với ảnh chụp khó (giấy xám, mực nhạt, ảnh HEIC), tách nền trước bằng công cụ chuyên dụng sẽ sạch hơn.

**Chèn vào Word.** Dùng Insert, Pictures, chọn file PNG, rồi chọn kiểu ngắt dòng "In Front of Text" để kéo chữ ký đặt chồng lên dòng tên. Nền trong suốt giúp chữ in bên dưới vẫn hiện rõ.

**Chữ ký trên điện thoại.** Mọi bước đều làm được trên trình duyệt điện thoại. Chụp xong, mở công cụ, chọn ảnh từ thư viện, chỉnh bằng các thanh trượt rồi tải PNG. File nằm trong mục Tải xuống hoặc ứng dụng Tệp.

## Lỗi thường gặp

**Vẫn còn quầng xám quanh chữ ký.** Ảnh có bóng đổ không đều. Hạ ngưỡng từng chút, kiểm tra bằng nền xem trước Tối. Nếu hạ tới mức nét bắt đầu mất mà bóng vẫn còn, cách nhanh nhất là chụp lại ở nơi sáng đều hơn.

**Báo "Không còn nét nào sau khi tách".** Ngưỡng đang thấp hơn cả độ sáng của nét mực nên mọi thứ bị xoá. Nâng Ngưỡng tách nền lên, hoặc kiểm tra xem ảnh có quá mờ không.

**Mép nét răng cưa khi phóng to.** Ảnh gốc quá nhỏ. Chụp gần hơn để chữ ký chiếm phần lớn khung hình, rồi tăng Độ mềm mép nét.

**Dòng kẻ giấy vẫn còn.** Dòng kẻ cũng là nét tối nên được giữ lại. Ký lại trên giấy trắng trơn là cách duy nhất cho kết quả sạch.

**Chữ ký bị cắt mất một phần.** Phần nét quá nhạt ở rìa bị coi là giấy nên khung cắt sát bỏ qua nó. Nâng ngưỡng một chút hoặc tăng Lề quanh chữ ký.

## Lưu ý an toàn

Chữ ký dạng ảnh rất dễ bị sao chép. Chỉ gửi file đã ký cho người cần nhận, không đăng file PNG chữ ký lên mạng xã hội hay nhóm chat đông người. Hình con dấu của cơ quan, doanh nghiệp chỉ được dùng theo quy định nội bộ và khi được phép.

Ảnh chữ ký được xử lý hoàn toàn trong trình duyệt trên máy bạn, không tải lên máy chủ. Đóng trang là dữ liệu tạm biến mất, chỉ còn file PNG bạn đã tải về.
