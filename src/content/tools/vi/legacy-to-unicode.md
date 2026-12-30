---
title: "Chuyển font TCVN3, VNI sang Unicode online | FastKit"
description: "Sửa lỗi font .VnTime, VNI-Times: dán văn bản bị lỗi kiểu “Céng hoµ x· héi” để chuyển sang Unicode chuẩn. Tự nhận dạng TCVN3 (ABC) và VNI Windows."
h1: "Chuyển TCVN3, VNI sang Unicode"
lead: "Văn bản soạn bằng font .VnTime hay VNI-Times mở trên máy khác hiện thành “Céng hoµ x· héi…”? Dán vào đây để đổi sang Unicode đọc được ở mọi nơi."
faq:
  - q: "Làm sao biết văn bản của tôi dùng bảng mã nào?"
    a: "Công cụ tự đoán bằng cách thử giải mã theo từng bảng mã và chấm điểm xem kết quả có giống âm tiết tiếng Việt không. Nếu kết quả vẫn lỗi, hãy chọn tay TCVN3 hoặc VNI trong ô Bảng mã nguồn."
  - q: "Tôi có tệp .doc cũ, có tải tệp lên được không?"
    a: "Công cụ chỉ nhận văn bản dán vào. Hãy mở tệp bằng Word hoặc LibreOffice, bấm Ctrl A, Ctrl C để chép toàn bộ nội dung, dán vào ô nhập rồi chép kết quả về và đổi font sang Times New Roman hoặc Arial."
  - q: "Vì sao chữ hoa có dấu bị đổi thành chữ thường?"
    a: "Bảng mã TCVN3 không có chỗ cho chữ hoa có dấu thanh; người soạn phải dùng font chữ hoa riêng như .VnTimeH. Nếu đoạn văn được gõ bằng font này, hãy chọn “TCVN3 chữ hoa”."
  - q: "Nội dung văn bản có bị gửi đi không?"
    a: "Không. Việc chuyển mã chạy hoàn toàn trên trình duyệt của bạn, phù hợp cả với công văn, hồ sơ nội bộ."
---

## Cách dùng

1. Mở tài liệu cũ, chép phần văn bản đang bị lỗi font (Ctrl A rồi Ctrl C) và dán vào ô **Văn bản bị lỗi font**.
2. Để ô **Bảng mã nguồn** ở chế độ *Tự nhận dạng*, hoặc chọn tay: TCVN3 (font .VnTime, .VnArial…), TCVN3 chữ hoa (font .VnTimeH…) hay VNI Windows (font VNI-Times…).
3. Kết quả Unicode hiện ngay. Bấm **Sao chép** hoặc **Tải .txt**, dán lại vào Word và chọn font Unicode như Times New Roman, Arial.

Văn bản được chuyển ngay trên máy bạn, không qua máy chủ nào.

## Vì sao văn bản cũ bị lỗi font?

Trước khi Unicode phổ biến, người Việt soạn thảo bằng các bảng mã riêng:

- **TCVN3 (ABC)**: mỗi chữ có dấu chiếm một ký tự, nằm ở vùng mã dành cho chữ Latin mở rộng. Ví dụ “ộ” được lưu thành ký tự “é”, nên “Cộng hoà” hiện thành “Céng hoµ” khi thiếu font .VnTime.
- **VNI Windows**: nhiều chữ có dấu được ghép từ nguyên âm và một ký tự dấu, ví dụ “ộ” = “o” + “ä”, nên “Cộng hoà” hiện thành “Coäng hoaø”.

Khi máy không có font tương ứng hoặc văn bản bị chép sang nơi dùng Unicode, các ký tự này hiện nguyên hình. Công cụ dùng bảng ánh xạ đầy đủ cho cả 134 chữ cái có dấu (thường và hoa), đối chiếu với bảng chuyển mã của bộ gõ Unikey. Với VNI, chuỗi ký tự dài được ưu tiên so khớp trước để không đổi nhầm.

## Lưu ý

- Chữ không dấu, số và ký hiệu thông thường được giữ nguyên.
- Nếu một tài liệu trộn nhiều font khác nhau, hãy chuyển từng đoạn và chọn bảng mã tay cho đoạn khó.
- Định dạng (đậm, nghiêng, bảng) không đi theo văn bản dán vào; hãy dán kết quả vào đúng vị trí cũ trong tài liệu.
- Sau khi có văn bản Unicode, bạn có thể [bỏ dấu tiếng Việt](/bo-dau-tieng-viet) hoặc [chuyển chữ hoa thường](/chuyen-chu-hoa-thuong).
