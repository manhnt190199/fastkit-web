---
title: "Cách đặt mật khẩu cho file PDF miễn phí | FastKit"
description: "Khoá file PDF bằng mật khẩu AES-256 trước khi gửi bảng lương, hợp đồng, hồ sơ cá nhân. Cách chọn mật khẩu, gửi cho người nhận và gỡ khi cần."
h1: "Cách đặt mật khẩu cho file PDF trước khi gửi đi"
lead: "Dành cho kế toán, nhân sự, người làm hồ sơ hay phải gửi file chứa thông tin riêng qua email, Zalo. Bạn sẽ biết cách khoá PDF đúng cách, chọn mật khẩu đủ mạnh, gửi mật khẩu an toàn và tránh những nhầm lẫn khiến file vẫn bị lộ."
tools: [protect-pdf, unlock-pdf, redact-pdf]
published: "2026-12-11"
updated: "2026-12-11"
faq:
  - q: "Đặt mật khẩu PDF có an toàn thật không?"
    a: "Mật khẩu mở file được mã hoá thật bằng AES, người không có mật khẩu không xem được nội dung. Độ an toàn phụ thuộc chủ yếu vào mật khẩu: mật khẩu ngắn, dễ đoán như ngày sinh có thể bị phần mềm dò ra. Riêng các hạn chế in, sao chép thì không tuyệt đối vì do phần mềm đọc PDF tự tuân thủ."
  - q: "Người nhận mở file PDF có mật khẩu trên điện thoại được không?"
    a: "Được. Phần lớn ứng dụng đọc PDF trên iPhone, Android, kể cả trình duyệt, sẽ hiện ô nhập mật khẩu khi mở file. Nếu người nhận dùng phần mềm rất cũ không mở được, hãy tạo lại file với kiểu mã hoá AES-128 và mật khẩu không dấu."
  - q: "Quên mật khẩu PDF thì làm thế nào?"
    a: "Không có cách lấy lại trên FastKit: mật khẩu không được lưu ở đâu cả, và công cụ Mở khoá PDF chỉ gỡ được khi bạn nhập đúng mật khẩu. Vì vậy luôn giữ bản gốc chưa khoá ở nơi an toàn."
  - q: "Đã đặt mật khẩu rồi có cần che số CCCD, số tài khoản nữa không?"
    a: "Nên che nếu người nhận không cần thấy những thông tin đó. Mật khẩu chỉ chặn người ngoài; ai có mật khẩu vẫn thấy toàn bộ nội dung và có thể chuyển tiếp file kèm mật khẩu cho người khác."
---

## Đặt mật khẩu PDF giúp được gì, không giúp được gì

Email gửi nhầm địa chỉ, nhóm Zalo có người lạ, máy tính dùng chung ở văn phòng: đó là những cách phổ biến khiến bảng lương hay bản sao giấy tờ rơi vào tay người khác. Một file PDF có mật khẩu mở sẽ chỉ hiện nội dung khi nhập đúng mật khẩu, nên dù file bị gửi nhầm, người nhận nhầm cũng không đọc được.

Nhưng mật khẩu không kiểm soát được người đã biết mật khẩu. Họ vẫn đọc, chụp màn hình, hoặc gửi tiếp cả file lẫn mật khẩu. Vì vậy hãy coi mật khẩu là một lớp khoá, kết hợp với việc bỏ bớt thông tin không cần thiết trước khi gửi.

## Hai loại mật khẩu trong file PDF

| | Mật khẩu mở file | Mật khẩu chủ sở hữu |
| --- | --- | --- |
| Tác dụng | Không nhập thì không xem được nội dung | Dùng để thay đổi quyền in, sao chép, chỉnh sửa |
| Mức bảo vệ | Mã hoá thật, không có mật khẩu là không đọc được | Phụ thuộc phần mềm đọc PDF có tuân thủ hay không |
| Ai cần biết | Người nhận file | Chỉ bạn, người tạo file |

Trên FastKit, mật khẩu mở file là bắt buộc. Mật khẩu chủ sở hữu là tuỳ chọn; nếu để trống, công cụ tự tạo một mật khẩu chủ ngẫu nhiên không lưu lại, để các hạn chế bạn chọn vẫn có hiệu lực.

## Các bước đặt mật khẩu PDF trên FastKit

Mở công cụ [Đặt mật khẩu PDF](/dat-mat-khau-pdf):

1. Kéo thả hoặc chọn file PDF cần khoá.
2. Nhập **Mật khẩu mở file**, rồi nhập lại ở ô **Nhập lại mật khẩu**. Tích **Hiện mật khẩu** nếu muốn kiểm tra lỗi gõ. Dòng **Độ mạnh** cho biết mật khẩu Yếu, Khá hay Mạnh.
3. Ở mục **Quyền của người mở file**, chọn các quyền: **Cho phép in**, **Cho phép sao chép chữ, hình**, **Cho phép chỉnh sửa, điền biểu mẫu, chú thích**. Mặc định cho phép in và sao chép, không cho chỉnh sửa.
4. Nếu muốn tự giữ quyền thay đổi các hạn chế, nhập **Mật khẩu chủ sở hữu**. Mật khẩu này phải khác mật khẩu mở file, nếu không ai mở được file cũng có toàn quyền.
5. Ở **Kiểu mã hoá**, giữ **AES-256 (khuyên dùng)**.
6. Bấm **Đặt mật khẩu**, chờ mã hoá xong rồi bấm **Tải về**. File mới có thêm đuôi `-co-mat-khau` trong tên.
7. Mở thử file vừa tải bằng chính máy của bạn, nhập mật khẩu để chắc chắn mọi thứ đúng trước khi gửi.

Nếu file của bạn đã có sẵn mật khẩu, công cụ sẽ báo file đang được bảo vệ. Hãy gỡ mật khẩu cũ trước rồi đặt mật khẩu mới.

## Chọn mật khẩu thế nào cho đủ mạnh

Phần mềm dò mật khẩu có thể thử rất nhiều tổ hợp liên tục, nên điểm yếu thường là chính mật khẩu chứ không phải thuật toán. Cách FastKit đánh giá độ mạnh khá đơn giản và dễ làm theo:

- **Yếu**: dưới 8 ký tự, chỉ một loại ký tự, hoặc bắt đầu bằng dãy quen thuộc như 1234, abcd, qwerty, password, matkhau.
- **Khá**: từ 8 đến 11 ký tự, có ít nhất hai loại (chữ thường, chữ hoa, số, ký hiệu).
- **Mạnh**: từ 12 ký tự trở lên có ít nhất hai loại, hoặc từ 16 ký tự trở lên.

Một cụm từ dài, dễ nhớ với bạn nhưng khó đoán với người khác là lựa chọn tốt, ví dụ `luong-thang12-phong-ketoan`. Tránh ngày sinh, số điện thoại, biển số xe, tên công ty: đây là những thứ người khác dễ đoán ra nhất.

Mật khẩu có dấu tiếng Việt dùng được với AES-256, nhưng người nhận phải gõ đúng y hệt, kể cả kiểu gõ dấu. Để tránh rắc rối, mật khẩu không dấu là an toàn hơn cho việc gửi cho người khác.

## AES-256 hay AES-128

| Kiểu mã hoá | Khi nào chọn | Lưu ý |
| --- | --- | --- |
| AES-256 (khuyên dùng) | Gần như mọi trường hợp | Nhận cả mật khẩu có dấu |
| AES-128 | Người nhận dùng phần mềm đọc PDF rất cũ, báo không mở được file AES-256 | Chỉ nhận mật khẩu không dấu: chữ cái tiếng Anh, số, ký hiệu |

Hầu hết ứng dụng đọc PDF hiện nay trên máy tính và điện thoại đều mở được file AES-256. Chỉ chuyển sang AES-128 khi đã có người báo lỗi cụ thể.

## Gửi file và mật khẩu cho người nhận

Sai lầm hay gặp nhất là gửi file và mật khẩu trong cùng một email hoặc cùng một tin nhắn. Khi đó, ai đọc được tin nhắn cũng mở được file, mật khẩu gần như vô tác dụng.

- Gửi file qua email, mật khẩu qua tin nhắn điện thoại, hoặc ngược lại.
- Với người nhận thường xuyên, thống nhất một quy tắc từ trước (ví dụ mật khẩu riêng cho từng người) thay vì gửi mật khẩu mỗi lần.
- Không ghi mật khẩu vào tên file hay tiêu đề email.

## Che bớt thông tin trước khi khoá

Nếu người nhận chỉ cần xem một phần, ví dụ phòng ban khác chỉ cần biết bạn đã nộp bản sao CCCD chứ không cần số CCCD, hãy che thông tin trước rồi mới đặt mật khẩu.

Dùng [Che thông tin PDF](/che-thong-tin-pdf): kéo trên trang để vẽ ô che, chọn độ nét rồi bấm **Che và lưu PDF**. Trang có ô che được chuyển thành ảnh, nên chữ bên dưới bị xoá thật chứ không chỉ bị phủ lên. Đổi lại, chữ trên trang đó không còn bôi đen hay tìm kiếm được. Tải file đã che về, sau đó mới đưa vào công cụ đặt mật khẩu. Với ảnh chụp giấy tờ, xem thêm [cách che thông tin ảnh CCCD khi gửi online](/huong-dan/cach-che-thong-tin-anh-cccd-khi-gui-online).

Đừng tô đen bằng hình chữ nhật trong Word hay phần mềm vẽ rồi xuất PDF: chữ bên dưới thường vẫn còn và có thể sao chép ra.

## Khi cần gỡ mật khẩu

Sao kê ngân hàng, hoá đơn điện tử thường gửi kèm mật khẩu, mỗi lần mở lại phải nhập rất phiền. Nếu bạn biết mật khẩu, [Mở khoá PDF](/mo-khoa-pdf) tạo một bản không cần mật khẩu để lưu trữ, in hay ghép file.

Công cụ tự nhận biết file có mật khẩu mở hay chỉ bị hạn chế quyền, rồi yêu cầu bạn nhập mật khẩu tương ứng. Nó không dò và không bẻ khoá mật khẩu: nhập sai thì không có kết quả. Chỉ gỡ mật khẩu cho file mà bạn có quyền sử dụng.

Bản đã gỡ mật khẩu không còn được bảo vệ, nên hãy cất ở nơi an toàn. Nếu cần gửi đi, đặt mật khẩu mới. Muốn ký tên trước khi gửi, xem [cách ký tên vào file PDF](/huong-dan/cach-ky-ten-vao-file-pdf).

## Lỗi thường gặp

**Người nhận báo sai mật khẩu dù gõ đúng.** Kiểm tra chữ hoa, chữ thường, dấu cách ở đầu hoặc cuối khi sao chép mật khẩu, và bộ gõ tiếng Việt đang bật làm biến chữ thành có dấu.

**Đã chặn in nhưng người nhận vẫn in được.** Quyền in, sao chép do phần mềm đọc PDF tự tuân thủ; một số phần mềm bỏ qua. Nếu nội dung không được phép lọt ra, hãy che thông tin hoặc không gửi file.

**Nút Đặt mật khẩu bị mờ.** Hai ô mật khẩu chưa khớp, hoặc bạn chọn AES-128 nhưng mật khẩu có dấu.

**Quên mật khẩu file đã khoá.** Không khôi phục được. Đây là lý do nên giữ bản gốc và ghi mật khẩu vào trình quản lý mật khẩu.

## Về quyền riêng tư

File và mật khẩu được xử lý ngay trong trình duyệt trên máy bạn, không tải lên máy chủ. Mật khẩu chỉ nằm trong bộ nhớ của trang trong lúc mã hoá và bị xoá khỏi ô nhập sau khi xong.
