---
title: "Chuyển mã màu HEX, RGB, HSL, CMYK, độ tương phản | FastKit"
description: "Đổi mã màu qua lại giữa HEX, RGB, HSL, HSV, CMYK, chọn màu trực quan và kiểm tra độ tương phản chữ/nền theo chuẩn WCAG AA, AAA. Miễn phí."
h1: "Chuyển mã màu và kiểm tra độ tương phản"
lead: "Nhập một mã màu ở bất kỳ dạng nào để có ngay HEX, RGB, HSL, HSV và CMYK. Kiểm tra màu chữ trên nền có đủ dễ đọc theo chuẩn WCAG hay không."
faq:
  - q: "Nhập màu theo những dạng nào?"
    a: "HEX 3, 4, 6 hoặc 8 chữ số (#f60, #ff6600, #ff660080), rgb()/rgba(), hsl()/hsla(), hsv(), cmyk(), tên màu tiếng Anh cơ bản như red, navy, hoặc ba số “255, 102, 0” được hiểu là RGB. Bạn cũng có thể chọn màu bằng ô chọn màu."
  - q: "Tỉ lệ tương phản bao nhiêu là đạt?"
    a: "Theo WCAG 2, chữ thường cần tối thiểu 4,5 : 1 để đạt mức AA và 7 : 1 để đạt AAA. Chữ lớn (từ 24px, hoặc từ khoảng 18,7px nếu in đậm) chỉ cần 3 : 1 cho AA và 4,5 : 1 cho AAA."
  - q: "Mã CMYK có dùng để in được không?"
    a: "CMYK ở đây tính bằng công thức chuyển đổi đơn giản từ RGB, phù hợp để tham khảo. Màu in thực tế còn phụ thuộc hồ sơ màu, máy in và giấy, nên với ấn phẩm quan trọng hãy hỏi nhà in."
  - q: "Vì sao chọn màu xong mã HEX hơi khác mã HSL tôi nhập?"
    a: "Màu trên màn hình chỉ có 256 mức cho mỗi kênh đỏ, xanh lá, xanh dương, nên khi đổi từ HSL sang HEX giá trị được làm tròn. Chênh lệch một đơn vị là bình thường và mắt thường không phân biệt được."
---

## Cách dùng

1. Nhập mã màu vào ô **Mã màu** hoặc bấm ô **Chọn màu**.
2. Xem mẫu màu và các định dạng HEX, RGB, HSL, HSV, CMYK; bấm **Sao chép** cạnh dạng cần dùng.
3. Ở phần **Kiểm tra độ tương phản**, nhập **Màu chữ** và **Màu nền** (hoặc dùng nút lấy màu phía trên). Công cụ hiển thị tỉ lệ, kết quả đạt/không đạt và đoạn chữ mẫu.

## Các hệ màu khác nhau thế nào?

- **HEX** và **RGB** mô tả màu bằng lượng đỏ, xanh lá, xanh dương (0–255), dùng nhiều trong CSS và thiết kế web.
- **HSL** dùng sắc độ (0–360°), độ bão hoà và độ sáng; dễ chỉnh khi muốn làm màu sáng hơn hay nhạt hơn.
- **HSV/HSB** tương tự HSL nhưng dùng “độ sáng” kiểu khác, thường gặp trong phần mềm đồ hoạ.
- **CMYK** là bốn màu mực in: lục lam, hồng sẫm, vàng, đen.

Độ tương phản được tính từ độ chói tương đối của hai màu theo công thức WCAG 2, cho kết quả từ 1 : 1 (giống nhau) đến 21 : 1 (đen trên trắng).

## Lưu ý

- Độ trong suốt (alpha) được giữ ở dạng HEX 8 chữ số, rgba(), hsla() nhưng bị bỏ qua khi tính tương phản.
- Tỉ lệ được làm tròn xuống 2 chữ số thập phân trước khi so với ngưỡng, nên 4,499 không được tính là đạt 4,5.
- Màu cuối cùng bạn nhập được ghi nhớ trên trình duyệt này. Cần đổi số hex sang thập phân? Dùng [Chuyển hệ cơ số](/chuyen-he-co-so).
