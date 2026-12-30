---
title: "Đổi định dạng file nén: RAR, 7Z sang ZIP | FastKit"
description: "Chuyển RAR, 7Z, TAR.GZ, TAR.BZ2, TAR.XZ sang ZIP để mở được ở mọi máy, hoặc ZIP sang TAR.GZ cho Linux. Xử lý trên trình duyệt, không tải file lên."
h1: "Đổi định dạng file nén"
lead: "Đồng nghiệp gửi file .rar hay .7z nhưng người nhận chỉ mở được ZIP? Đổi sang ZIP trong vài giây, giữ nguyên thư mục và tên file — làm ngay trên máy bạn."
faq:
  - q: "Đổi được từ định dạng nào sang định dạng nào?"
    a: "Đầu vào: RAR, 7Z, ZIP, TAR, TAR.GZ, TAR.BZ2, TAR.XZ, GZ. Đầu ra: ZIP hoặc TAR.GZ. Công cụ không tạo được RAR hay 7Z."
  - q: "Vì sao không tạo được file RAR?"
    a: "RAR là định dạng độc quyền: chỉ WinRAR được phép tạo file RAR. 7Z hiện chưa có bộ ghi chạy được trong trình duyệt. ZIP thì mọi máy đều mở được sẵn nên là lựa chọn an toàn nhất để gửi đi."
  - q: "File nén có mật khẩu đổi được không?"
    a: "ZIP có mật khẩu: nhập mật khẩu để đổi. Lưu ý file kết quả KHÔNG còn mật khẩu. RAR và 7Z có mật khẩu hiện chưa đọc được."
  - q: "Đổi định dạng có làm hỏng hay mất file không?"
    a: "Không. Từng file được giải nén rồi nén lại nguyên vẹn, có kiểm tra lỗi dữ liệu khi đọc. Chỉ liên kết (symlink) và thư mục rỗng không được giữ lại. Ngày sửa đổi gốc của file không được giữ."
  - q: "Giới hạn dung lượng?"
    a: "File nén tối đa 100 MB, tổng dữ liệu sau giải nén tối đa 500 MB mỗi lần. File lớn hơn nên đổi bằng 7-Zip trên máy tính."
---

## Cách đổi định dạng file nén

1. Thả file **.rar, .7z, .tar.gz** hoặc **.zip** vào khung phía trên.
2. Chọn **Chuyển sang**: *ZIP* (mặc định với RAR/7Z/TAR) hoặc *TAR.GZ* (mặc định với ZIP).
3. Chọn mức nén, nhập mật khẩu nếu file có khoá.
4. Bấm **Chuyển đổi** rồi tải file mới về.

## ZIP hay TAR.GZ?

- **ZIP**: mở được ngay trên Windows, macOS, điện thoại mà không cần cài gì — phù hợp để gửi cho người khác.
- **TAR.GZ**: phổ biến trên Linux và máy chủ, thường dùng khi đưa mã nguồn hoặc bản sao lưu lên server.

Ảnh, video và file đã nén sẵn bên trong được lưu nguyên, vì nén lại không làm chúng nhỏ hơn. Chỉ cần lấy vài file? Dùng [Giải nén file](/giai-nen-file). Trang riêng: [RAR sang ZIP](/rar-sang-zip), [7Z sang ZIP](/7z-sang-zip).
