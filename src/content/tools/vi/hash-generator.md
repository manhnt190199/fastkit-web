---
title: "Tạo mã hash MD5, SHA-256 online cho văn bản, file | FastKit"
description: "Tính MD5, SHA-1, SHA-256, SHA-384, SHA-512 cho văn bản và file đến 100 MB, so sánh với hash mong đợi. Miễn phí, xử lý ngay trên máy bạn."
h1: "Tạo mã hash MD5, SHA-1, SHA-256, SHA-512"
lead: "Tính mã băm (hash, checksum) cho văn bản hoặc file ngay trong trình duyệt và so sánh với mã được công bố để biết file tải về có nguyên vẹn không."
faq:
  - q: "Hash dùng để làm gì?"
    a: "Hash là “dấu vân tay” cố định độ dài của dữ liệu. Chỉ cần đổi một byte, mã hash sẽ khác hoàn toàn. Vì vậy người ta dùng nó để kiểm tra file tải về có bị lỗi hay bị sửa không, hoặc để so sánh hai file mà không cần mở ra."
  - q: "File có bị tải lên máy chủ không?"
    a: "Không. File được đọc và tính hash ngay trên máy bạn, không gửi đi đâu. Giới hạn 100 MB mỗi file để trình duyệt không bị quá tải."
  - q: "Vì sao hash của cùng một câu ở công cụ khác lại khác?"
    a: "Thường do khác cách mã hoá ký tự hoặc có thêm dấu cách, xuống dòng ở cuối. FastKit luôn băm văn bản dưới dạng byte UTF-8, đúng như nội dung trong ô nhập, kể cả ký tự xuống dòng."
  - q: "Có nên dùng MD5 để lưu mật khẩu không?"
    a: "Không. MD5 và SHA-1 đã bị phá về mặt va chạm, và các hàm hash nhanh nói chung không phù hợp để lưu mật khẩu. Hãy dùng các thuật toán chuyên dụng như bcrypt, scrypt hoặc Argon2 ở phía máy chủ."
  - q: "Hash có giải ngược ra dữ liệu gốc được không?"
    a: "Không. Hash là hàm một chiều, không phải mã hoá. Các trang “giải mã MD5” thực chất chỉ tra bảng các chuỗi phổ biến đã được tính sẵn."
---

## Cách dùng

1. Chọn thẻ **Văn bản** hoặc **File**.
2. Bật các thuật toán cần tính: MD5, SHA-1, SHA-256, SHA-384, SHA-512. Có thể bật **Chữ IN HOA (A–F)** nếu nơi bạn so sánh dùng chữ hoa.
3. Với văn bản, gõ hoặc dán nội dung — kết quả cập nhật ngay. Với file, bấm **Chọn file** (mọi loại file, tối đa 100 MB) và chờ thanh tiến độ chạy xong.
4. Dán mã hash từ trang tải phần mềm vào ô **So sánh với hash mong đợi**. Công cụ báo khớp với thuật toán nào, hoặc gợi ý thuật toán phù hợp theo độ dài chuỗi.

## Nên chọn thuật toán nào?

- **SHA-256** là lựa chọn phổ biến nhất hiện nay để kiểm tra file cài đặt, ảnh đĩa, bản sao lưu.
- **SHA-512, SHA-384** cho mã dài hơn, dùng khi hệ thống yêu cầu.
- **MD5, SHA-1** vẫn gặp nhiều trên các trang tải cũ; đủ để phát hiện file tải lỗi nhưng không chống được người cố tình làm giả.

## Lưu ý

- SHA được tính bằng WebCrypto của trình duyệt. Khi trang không chạy qua https, trình duyệt tắt WebCrypto, công cụ tự chuyển sang bản JavaScript tương đương — kết quả giống hệt, chỉ chậm hơn với file lớn.
- Tính hash là việc nặng: file vài chục MB trên điện thoại có thể mất vài giây.
- Cần mã hoá dữ liệu sang dạng văn bản thay vì băm? Dùng [Mã hoá Base64](/ma-hoa-base64).
