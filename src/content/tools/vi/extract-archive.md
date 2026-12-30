---
title: "Giải nén file ZIP, RAR, 7Z online miễn phí | FastKit"
description: "Mở file ZIP, RAR, 7Z, TAR.GZ ngay trên trình duyệt: xem danh sách, tải từng file hoặc tải cả gói ZIP. Không cài phần mềm, file không bị tải lên."
h1: "Giải nén file ZIP, RAR, 7Z"
lead: "Nhận được file .rar hay .7z mà máy không có WinRAR? Thả vào đây để xem bên trong có gì và lấy ra đúng file bạn cần — việc giải nén diễn ra ngay trên máy của bạn."
faq:
  - q: "Công cụ mở được những định dạng nào?"
    a: "ZIP, RAR (RAR4 và RAR5), 7Z, TAR, TAR.GZ (TGZ), TAR.BZ2, TAR.XZ và file .gz chứa một file đơn. File .bz2/.xz chỉ chứa một file đơn (không phải TAR) hiện chưa mở được."
  - q: "File nén có mật khẩu thì sao?"
    a: "Với ZIP đặt mật khẩu, công cụ hiện ô nhập mật khẩu và giải nén ngay trên máy bạn; mật khẩu không được gửi đi đâu. RAR và 7Z có mật khẩu hiện chưa giải được — hãy dùng WinRAR hoặc 7-Zip trên máy tính."
  - q: "File của tôi có bị tải lên máy chủ không?"
    a: "Không. File nén được đọc và giải nén bằng WebAssembly ngay trong trình duyệt. FastKit không nhận, không lưu nội dung file của bạn."
  - q: "Giới hạn dung lượng là bao nhiêu?"
    a: "File nén tối đa 100 MB. Mỗi lần tải, tổng dữ liệu sau giải nén tối đa 500 MB và công cụ đọc tối đa 10.000 mục — giới hạn này chặn các “bom nén” cố tình làm treo máy. File quá lớn nên giải nén bằng phần mềm trên máy tính."
  - q: "Vì sao tên file tiếng Việt bị lỗi font?"
    a: "Một số file ZIP tạo bằng công cụ cũ trên Windows lưu tên file theo bảng mã riêng thay vì Unicode, nên tên có dấu có thể hiển thị sai. Nội dung file bên trong vẫn nguyên vẹn, bạn chỉ cần đổi lại tên sau khi tải."
  - q: "RAR chia nhiều phần (.part1.rar) có mở được không?"
    a: "Chưa. Công cụ chỉ đọc một file nén hoàn chỉnh. Với RAR chia phần, hãy ghép bằng WinRAR/7-Zip trên máy tính."
---

## Cách giải nén file online

1. Kéo thả file **.zip, .rar, .7z, .tar.gz** vào khung phía trên (hoặc bấm **Chọn file**).
2. Công cụ chỉ đọc danh sách file bên trong — chưa giải nén gì cả, nên kể cả file lớn cũng mở nhanh.
3. Bấm nút tải bên cạnh một file để lấy riêng file đó.
4. Muốn lấy nhiều file: tick chọn file hoặc cả thư mục rồi bấm **Tải … file đã chọn (.zip)**, hoặc **Tải tất cả (.zip)**.
5. Nếu có biểu tượng ổ khoá, nhập mật khẩu trước khi tải.

## An toàn khi mở file nén lạ

File nén nhận qua email, Zalo hay tải từ mạng có thể chứa tên file độc hại (kiểu `../../` để ghi đè thư mục khác) hoặc là “bom nén” — vài KB nhưng giải ra hàng chục GB. Công cụ làm sạch mọi đường dẫn trước khi hiển thị và tải về, bỏ qua liên kết (symlink), kiểm tra dung lượng trước khi giải nén và **không bao giờ mở hay chạy** file bên trong trên trang. Dù vậy, file .exe hay file Office có macro lấy từ nguồn lạ vẫn có thể nguy hiểm khi bạn mở trên máy — hãy quét virus trước khi chạy.

## Giới hạn cần biết

- Trình duyệt phải nạp cả file nén vào bộ nhớ, nên file rất lớn có thể chạy chậm trên điện thoại.
- RAR và 7Z chỉ **đọc** được; muốn đổi sang ZIP hãy dùng [Đổi định dạng file nén](/chuyen-doi-file-nen) hoặc trang [RAR sang ZIP](/rar-sang-zip).
- Cần gom nhiều file thành một file nén? Dùng [Nén file thành ZIP](/nen-file-zip).
