---
title: "Chuyển ảnh sang ICO online, tạo icon Windows | FastKit"
description: "Đổi PNG, JPG, SVG thành file .ico nhiều cỡ (16–256 px) để thay icon shortcut, thư mục trên Windows, kèm .icns cho Mac. Xử lý ngay trên trình duyệt."
h1: "Chuyển ảnh sang ICO"
lead: "Tạo file icon .ico chuẩn cho Windows (và .icns cho Mac) từ logo, ảnh PNG, JPG hoặc SVG. Chọn cắt vuông hoặc giữ nguyên ảnh, thêm khoảng đệm, bo góc, màu nền và xem trước ở đúng kích thước thật."
faq:
  - q: "File ICO tạo ra chứa những cỡ nào?"
    a: "Mặc định đủ 7 cỡ: 16, 24, 32, 48, 64, 128 và 256 px trong một file. Windows tự chọn cỡ hợp với từng chỗ hiển thị (thanh tác vụ, menu, chế độ xem biểu tượng lớn) và tỉ lệ màn hình. Bạn có thể bỏ bớt cỡ, nhưng nên giữ ít nhất 16, 32, 48 và 256."
  - q: "Vì sao cỡ nhỏ lưu dạng bitmap mà cỡ 256 lại là PNG?"
    a: "Đây là cách Microsoft khuyên dùng: bitmap 32 bit được mọi phiên bản Windows và phần mềm đọc ICO hiểu, còn ảnh 256 px nếu lưu bitmap sẽ nặng khoảng 260 KB nên được nén PNG. Nếu chỉ dùng trên Windows Vista trở lên hoặc cho website, bật Lưu tất cả dạng PNG để file nhỏ hơn."
  - q: "Đổi được icon của file .exe không?"
    a: "Không. Công cụ này tạo file .ico để gán cho shortcut (lối tắt) hoặc thư mục. Icon nằm bên trong file .exe là một phần của chương trình; sửa nó cần phần mềm chỉnh tài nguyên và sẽ làm hỏng chữ ký số của chương trình. Cách an toàn là tạo shortcut tới .exe rồi đổi icon của shortcut."
  - q: "Đã đổi icon nhưng Windows vẫn hiện icon cũ?"
    a: "Windows lưu tạm icon trong bộ nhớ đệm. Hãy khởi động lại Windows Explorer (Ctrl Shift Esc, tìm Windows Explorer, chọn Restart) hoặc đăng xuất rồi đăng nhập lại. Với ứng dụng đã ghim trên thanh tác vụ, cần bỏ ghim rồi ghim lại."
  - q: "Ảnh gốc nên lớn bao nhiêu?"
    a: "Từ 256 px trở lên cho ICO, từ 1024 px nếu cần ICNS cho Mac, hoặc dùng file SVG. Ảnh nhỏ hơn vẫn tạo được nhưng các cỡ lớn sẽ bị phóng to và trông mờ; công cụ hiện cảnh báo khi điều này xảy ra."
  - q: "Tạo nhiều icon một lúc được không?"
    a: "Được. Thả tối đa 20 ảnh, mỗi ảnh thành một file .ico (và .icns nếu chọn) riêng, cùng tuỳ chọn. Một file kết quả thì tải thẳng, nhiều file thì tải gộp thành ZIP."
  - q: "Ảnh có bị tải lên mạng không?"
    a: "Không. Ảnh được giải mã, vẽ lại và đóng gói thành ICO ngay trên trình duyệt của bạn, không gửi tới máy chủ nào."
---

## Cách chuyển ảnh sang ICO

1. Thả một hoặc nhiều ảnh PNG, JPG, WebP hoặc SVG vào khung phía trên (hoặc dán ảnh bằng Ctrl V).
2. Chọn **Cách đặt ảnh vào ô vuông**: *Cắt vuông* lấy phần giữa ảnh, phủ kín icon; *Giữ nguyên* đặt trọn ảnh vào ô, phần thiếu để trong suốt hoặc tô màu nền.
3. Chỉnh **Khoảng đệm** nếu logo sát mép, **Bo góc** nếu muốn icon dạng ô vuông bo tròn, chọn **Nền** trong suốt hoặc một màu.
4. Xem trước icon ở cỡ thật 16 đến 128 px trên nền sáng và nền tối, như trên màn hình nền và thanh tác vụ chế độ tối.
5. Chọn **Định dạng xuất**: ICO (Windows), ICNS (Mac), PNG từng cỡ — chọn được nhiều cùng lúc.
6. Bấm **Tạo icon** rồi tải file về.

## Nên giữ những cỡ nào?

File .ico là một "hộp" chứa nhiều ảnh cùng hình nhưng khác kích thước. Windows lấy ảnh có sẵn gần nhất rồi co giãn cho vừa chỗ hiển thị, nên thiếu cỡ thì icon dễ nhoè, đủ cỡ thì icon nét ở mọi chỗ:

| Cỡ | Thường dùng ở đâu |
| --- | --- |
| 16 px | Chế độ Biểu tượng nhỏ, Chi tiết, Danh sách trong File Explorer, thanh tiêu đề cửa sổ |
| 24, 32 px | Thanh tác vụ, menu Start |
| 48 px | Chế độ Biểu tượng vừa, màn hình nền |
| 64, 128 px | Màn hình đặt tỉ lệ 125–200%, nơi cần icon to hơn |
| 256 px | Chế độ Biểu tượng lớn và rất lớn |

Khi màn hình đặt tỉ lệ 150%, icon 16 px được hiển thị bằng 24 px thật và icon 32 px bằng 48 px thật, nên các cỡ 24 và 48 giúp icon không bị nhoè trên laptop màn hình sắc nét.

## Gán icon cho shortcut và thư mục trên Windows

**Shortcut (lối tắt):** nhấp chuột phải vào shortcut → **Properties** (Thuộc tính) → thẻ **Shortcut** → **Change Icon…** → **Browse…** → chọn file .ico vừa tải → **OK** → **Apply**.

**Thư mục:** nhấp chuột phải vào thư mục → **Properties** → thẻ **Customize** → **Change Icon…** → **Browse…** → chọn file .ico → **OK**. Một số thư mục đặc biệt (thư mục hệ thống, gốc ổ đĩa) không có thẻ Customize.

Lưu ý:

- Để file .ico ở một chỗ cố định (VD `C:\Icons`). Windows chỉ ghi đường dẫn tới file, nếu bạn xoá hoặc di chuyển file thì icon sẽ trở lại mặc định.
- Ứng dụng đã ghim trên thanh tác vụ: đổi icon cho shortcut trên màn hình nền, bỏ ghim ứng dụng cũ rồi ghim lại từ shortcut đó.
- Icon chưa đổi ngay là do bộ nhớ đệm icon: khởi động lại Windows Explorer trong Task Manager hoặc khởi động lại máy.
- Cách này không đổi icon nằm bên trong file .exe, chỉ đổi icon của shortcut hoặc thư mục.

Hướng dẫn từng bước kèm cách xử lý lỗi: [Cách đổi icon ứng dụng trên Windows](/huong-dan/cach-doi-icon-ung-dung-tren-windows).

## Dùng icon trên Mac

Mở file PNG cỡ lớn (hoặc file .icns) bằng Preview, chọn **Edit → Select All**, rồi **Edit → Copy**. Chọn thư mục hoặc ứng dụng cần đổi, nhấn **Cmd I** để mở cửa sổ **Get Info**, bấm vào icon nhỏ ở góc trên bên trái và nhấn **Cmd V**. Muốn trả lại icon gốc: bấm vào icon nhỏ đó và nhấn phím Delete.

File .icns gồm các cỡ từ 16 đến 1024 px, cả bản Retina @2x. Cỡ lớn hơn ảnh gốc được bỏ qua thay vì phóng to vô ích; macOS dùng cỡ lớn nhất có trong file.

## ICO, favicon và PNG khác gì nhau?

- **ICO cho Windows** cần đủ cỡ tới 256 px. Đây là việc của công cụ này.
- **Favicon cho website** chỉ cần 16, 32, 48 px kèm vài ảnh PNG cho điện thoại: dùng [Tạo favicon](/tao-favicon) để có luôn đoạn HTML.
- **Bộ PNG từng cỡ** hữu ích khi phần mềm yêu cầu ảnh PNG riêng, hoặc để dán làm icon trên Mac.

Ảnh chưa vuông, muốn chọn đúng vùng cần lấy? Cắt trước bằng [Cắt ảnh hình tròn](/cat-anh-hinh-tron) hoặc [Cắt ảnh](/cat-anh).
