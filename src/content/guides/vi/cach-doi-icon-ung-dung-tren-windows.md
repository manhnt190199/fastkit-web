---
title: "Cách đổi icon ứng dụng, thư mục trên Windows | FastKit"
description: "Tự làm file .ico từ ảnh rồi đổi icon cho shortcut, thư mục, ứng dụng ghim trên thanh tác vụ Windows 10, 11. Cách xử lý icon không đổi, bị mờ, và trên Mac."
h1: "Cách đổi icon ứng dụng và thư mục trên Windows bằng ảnh của bạn"
lead: "Dành cho người muốn thư mục dự án, shortcut tới phần mềm hay trang web có icon riêng dễ nhận ra. Bạn sẽ biết cách biến một ảnh bất kỳ thành file .ico chuẩn, gán cho shortcut và thư mục, và xử lý khi Windows vẫn hiện icon cũ."
tools: [image-to-ico, favicon-generator, crop-image]
published: "2026-12-11"
updated: "2026-12-11"
faq:
  - q: "Đổi icon có làm hỏng phần mềm không?"
    a: "Không, nếu bạn đổi icon của shortcut hoặc thư mục như hướng dẫn. Windows chỉ ghi lại đường dẫn tới file .ico; chương trình gốc không bị sửa. Bạn có thể trả về icon mặc định bất cứ lúc nào."
  - q: "Dùng ảnh PNG làm icon trực tiếp được không?"
    a: "Hộp thoại Change Icon của Windows nhận file .ico, .exe, .dll chứ không nhận PNG hay JPG. Hãy chuyển ảnh sang .ico trước; việc này mất vài giây và làm ngay trên trình duyệt."
  - q: "Vì sao icon của tôi bị mờ ở thanh tác vụ?"
    a: "Thường do file .ico thiếu cỡ nhỏ (16, 24, 32 px) nên Windows phải thu nhỏ từ ảnh lớn, hoặc do ảnh gốc quá nhỏ nên cỡ lớn bị phóng to. Tạo lại file .ico với đủ 7 cỡ từ ảnh 256 px trở lên hoặc file SVG."
  - q: "Đổi icon cho cả loại file (VD mọi file .pdf) được không?"
    a: "Icon của một loại file do ứng dụng mặc định mở loại file đó quyết định. Cách trong bài chỉ áp dụng cho từng shortcut và từng thư mục, không đổi icon cho cả loại file."
  - q: "Đổi icon thư mục rồi chép sang máy khác có giữ không?"
    a: "Chỉ khi máy kia có file .ico ở đúng đường dẫn cũ. Windows lưu đường dẫn tới file icon trong file ẩn desktop.ini của thư mục; nếu không tìm thấy file .ico, thư mục hiện lại icon mặc định."
---

## Đổi được gì, không đổi được gì

Trước khi bắt đầu, nên biết rõ phạm vi để khỏi mất công:

- **Shortcut (lối tắt)**: đổi được, kể cả shortcut tới phần mềm, tới thư mục hay tới trang web trên màn hình nền.
- **Thư mục**: đổi được với thư mục thường do bạn tạo. Một số vị trí đặc biệt như gốc ổ đĩa hay thư mục hệ thống không có tuỳ chọn này.
- **Ứng dụng ghim trên thanh tác vụ, menu Start**: đổi được qua shortcut của chúng, cần thêm vài bước (xem bên dưới).
- **File .exe**: không đổi được bằng cách này. Icon nằm bên trong file chương trình; sửa nó cần phần mềm chỉnh tài nguyên và làm hỏng chữ ký số. Hãy tạo shortcut tới .exe rồi đổi icon của shortcut, kết quả nhìn trên màn hình nền là như nhau.
- **Một số ứng dụng cài từ Microsoft Store** không có nút đổi icon trong Properties.

Hộp thoại đổi icon của Windows chỉ nhận file **.ico** (hoặc .exe, .dll có chứa icon), không nhận PNG hay JPG. Vì vậy bước đầu tiên luôn là có một file .ico tốt.

## Bước 1: Tạo file .ico từ ảnh

Mở công cụ [Chuyển ảnh sang ICO](/anh-sang-ico):

1. Thả ảnh vào khung. Ảnh PNG nền trong suốt cho kết quả đẹp nhất; JPG, WebP, SVG cũng được. Có thể thả nhiều ảnh, mỗi ảnh thành một file .ico.
2. Ở **Cách đặt ảnh vào ô vuông**, chọn **Cắt vuông** cho ảnh chụp, ảnh đại diện; chọn **Giữ nguyên** cho logo hình chữ nhật để không bị cắt mất chữ.
3. Nếu logo sát mép, tăng **Khoảng đệm** khoảng 5–10%. Muốn icon dạng ô vuông bo tròn giống ứng dụng hiện đại, chọn **Nền** là *Màu* và kéo **Bo góc** lên khoảng 20%.
4. Nhìn hai dải xem trước ở **kích thước thật** trên nền sáng và nền tối. Đây là bước quan trọng nhất: icon trông đẹp ở 256 px chưa chắc còn nhận ra ở 16 px.
5. Giữ nguyên đủ 7 cỡ (16, 24, 32, 48, 64, 128, 256 px) và bấm **Tạo icon**, tải file .ico về.

Ảnh có chủ thể lệch khỏi giữa? Cắt trước bằng [Cắt ảnh](/cat-anh) rồi mới chuyển sang .ico. Ảnh gốc nên từ 256 px trở lên. Ảnh nhỏ hơn vẫn tạo được nhưng cỡ lớn sẽ mờ; công cụ hiện cảnh báo khi điều này xảy ra. Nếu logo của bạn là file SVG thì càng tốt, mọi cỡ đều nét.

Ảnh JPG không có vùng trong suốt nên nền trắng của ảnh sẽ nằm luôn trong icon. Xem thêm mẹo ở [JPG sang ICO](/jpg-sang-ico) và [PNG sang ICO](/png-sang-ico).

**Cất file .ico ở chỗ cố định.** Windows không chép icon vào shortcut mà chỉ ghi đường dẫn tới file. Nếu để file trong thư mục Downloads rồi lỡ dọn dẹp, icon sẽ trở về mặc định. Tạo một thư mục riêng, ví dụ `C:\Icons`, và để mọi file icon ở đó.

## Bước 2: Đổi icon cho shortcut

1. Nhấp chuột phải vào shortcut, chọn **Properties** (Thuộc tính). Có thể chọn shortcut rồi nhấn **Alt Enter** cho nhanh.
2. Mở thẻ **Shortcut**, bấm **Change Icon…**.
3. Bấm **Browse…**, tìm tới file .ico vừa tạo, bấm **Open**.
4. Bấm **OK**, rồi **Apply** (hoặc **OK**) ở cửa sổ Properties.

Chưa có shortcut, chỉ có file .exe? Nhấp chuột phải vào file .exe và chọn **Send to → Desktop (create shortcut)**. Trên Windows 11, mục **Send to** nằm trong **Show more options**. Một cách khác: giữ phím Alt và kéo file .exe ra màn hình nền để tạo shortcut.

Muốn trả lại icon cũ: mở lại **Change Icon…**, bấm **Browse…** và chọn lại chính file .exe của chương trình, icon gốc sẽ hiện trong danh sách.

## Bước 3: Đổi icon cho thư mục

1. Nhấp chuột phải vào thư mục, chọn **Properties**.
2. Mở thẻ **Customize**, ở phần **Folder icons** bấm **Change Icon…**.
3. Bấm **Browse…**, chọn file .ico, bấm **OK**, rồi **OK** lần nữa.

Muốn bỏ icon riêng, mở lại hộp thoại đó và bấm **Restore Defaults**.

Windows ghi cài đặt này vào một file ẩn tên `desktop.ini` bên trong thư mục. Đừng xoá file này nếu muốn giữ icon. Nếu chế độ xem đang để Biểu tượng lớn mà icon chưa hiện, thử đổi qua lại chế độ xem hoặc làm theo phần "Icon không đổi" bên dưới.

## Ứng dụng ghim trên thanh tác vụ và menu Start

Thanh tác vụ giữ bản sao shortcut riêng của nó, nên đổi icon của shortcut trên màn hình nền không tự đổi icon đã ghim. Cách chắc chắn nhất:

1. Đổi icon cho một shortcut trên màn hình nền như Bước 2.
2. Nhấp chuột phải vào ứng dụng trên thanh tác vụ, chọn **Unpin from taskbar**.
3. Nhấp chuột phải vào shortcut vừa đổi icon, chọn **Pin to taskbar** (Windows 11: nằm trong **Show more options** nếu không thấy ngay).

Với menu Start, các ứng dụng desktop cũng là shortcut: nhấp chuột phải vào ứng dụng trong danh sách, chọn **More → Open file location**, rồi đổi icon cho shortcut mở ra như Bước 2. Shortcut dùng chung cho mọi tài khoản có thể yêu cầu quyền quản trị.

## Icon không đổi, bị mờ hoặc có viền lạ

**Vẫn hiện icon cũ.** Windows lưu icon trong bộ nhớ đệm để mở thư mục cho nhanh. Mở Task Manager bằng **Ctrl Shift Esc**, tìm **Windows Explorer**, nhấp chuột phải và chọn **Restart**. Màn hình nền và thanh tác vụ sẽ biến mất một chút rồi hiện lại. Nếu vẫn chưa được, đăng xuất rồi đăng nhập lại hoặc khởi động lại máy.

**Icon mờ ở thanh tác vụ, menu.** File .ico thiếu cỡ nhỏ hoặc ảnh gốc quá nhỏ. Tạo lại với đủ 7 cỡ. Khi màn hình đặt tỉ lệ 125% hay 150%, Windows dùng cỡ 24, 32, 48 px nhiều hơn cỡ 16 px, nên đừng bỏ các cỡ này.

**Icon có ô trắng hoặc viền trắng.** Ảnh gốc có nền trắng (thường là JPG). Dùng PNG nền trong suốt, hoặc chủ động chọn màu nền và bo góc để ô nền trông có chủ ý.

**Icon gần như biến mất trên thanh tác vụ tối.** Logo màu đen trên nền trong suốt sẽ chìm trong chế độ tối. Thêm nền sáng bo góc, hoặc dùng bản logo màu sáng.

**Icon mất sau khi dọn file.** File .ico đã bị xoá hoặc di chuyển. Chép lại vào chỗ cũ hoặc gán lại icon.

## Trên Mac thì sao?

macOS không dùng .ico mà dùng ảnh PNG hoặc file .icns. Trong [Chuyển ảnh sang ICO](/anh-sang-ico), tích thêm **ICNS (Mac)** hoặc **PNG từng cỡ** ở phần Định dạng xuất. Sau đó:

1. Mở file PNG lớn nhất (hoặc file .icns) bằng **Preview**, chọn **Edit → Select All** rồi **Edit → Copy**.
2. Chọn thư mục hoặc ứng dụng cần đổi trong Finder, nhấn **Cmd I** để mở **Get Info**.
3. Bấm vào icon nhỏ ở góc trên bên trái cửa sổ Get Info, nhấn **Cmd V**.

Muốn trả lại icon gốc, bấm vào icon nhỏ đó và nhấn phím Delete. Đổi icon ứng dụng có thể yêu cầu mật khẩu quản trị; một số ứng dụng hệ thống không cho đổi, và bản cập nhật ứng dụng có thể đưa icon cũ trở lại.

## Icon cho website là chuyện khác

Nếu bạn cần icon hiện trên tab trình duyệt cho trang web của mình, đó là favicon, cần bộ file và đoạn HTML khác. Dùng [Tạo favicon](/tao-favicon) để có đủ favicon.ico, icon cho iPhone, Android và đoạn mã dán vào trang.

## Về quyền riêng tư

Ảnh được chuyển thành .ico ngay trong trình duyệt trên máy bạn, không tải lên máy chủ. Logo công ty hay ảnh cá nhân đều không rời khỏi máy.
