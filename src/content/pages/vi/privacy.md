---
title: "Chính sách quyền riêng tư | FastKit"
description: "FastKit xử lý file ngay trên trình duyệt, không tải lên máy chủ. Tài khoản là tuỳ chọn; thống kê không dùng cookie. Xem dữ liệu nào được lưu và bao lâu."
h1: "Chính sách quyền riêng tư"
updated: "2026-12-08"
---

FastKit được xây dựng theo nguyên tắc **dữ liệu của bạn ở lại trên máy của bạn**. Trang này giải thích trung thực những gì xảy ra khi bạn dùng FastKit, theo tinh thần Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân.

## 1. File và nội dung bạn xử lý

- Mọi công cụ (PDF, ảnh, văn bản, lập trình, tiện ích Việt Nam) chạy **hoàn toàn trên trình duyệt** của bạn bằng JavaScript và WebAssembly.
- File bạn chọn và văn bản bạn nhập **không được gửi lên máy chủ FastKit** hay bất kỳ máy chủ, dịch vụ, API nào của bên thứ ba — kể cả khi bạn đã đăng nhập.
- Kết quả (file đã nén, đã chuyển đổi…) được tạo trong bộ nhớ trình duyệt và tải thẳng về máy bạn. Khi bạn đóng hoặc tải lại trang, dữ liệu đó bị xoá khỏi bộ nhớ.
- Chế độ **"Chất lượng cao (LibreOffice)"** của công cụ Word/Excel/PowerPoint sang PDF cũng chạy trên trình duyệt: khi bạn bấm dùng, trình duyệt tải bộ chuyển đổi LibreOffice (khoảng 80 MB, phát hành theo giấy phép MPL-2.0) **từ chính máy chủ FastKit** về máy bạn và lưu đệm cho lần sau. Đây là chiều tải xuống; file của bạn vẫn không được gửi đi.
- Máy chủ FastKit không có chức năng nhận file tải lên: mọi yêu cầu gửi tới máy chủ bị giới hạn ở vài chục KB, chỉ đủ cho dữ liệu tài khoản và thống kê mô tả ở dưới.

## 2. Tài khoản (không bắt buộc)

Bạn dùng được mọi công cụ mà không cần tài khoản. Nếu bạn **tự nguyện** tạo tài khoản, FastKit lưu trên máy chủ của mình:

| Dữ liệu | Mục đích |
|---|---|
| Email | Đăng nhập, gửi email xác nhận và đặt lại mật khẩu |
| Tên hiển thị (nếu bạn nhập) | Hiển thị trên giao diện |
| Mật khẩu — chỉ lưu **dạng băm** (scrypt), không ai đọc được mật khẩu gốc | Đăng nhập bằng email |
| Khi đăng nhập bằng Google: mã định danh tài khoản Google, tên và ảnh đại diện Google cung cấp | Đăng nhập bằng Google |
| Danh sách công cụ yêu thích và dùng gần đây (chỉ là mã công cụ) | Đồng bộ giữa các thiết bị |
| Phiên đăng nhập: thời điểm tạo, lần hoạt động cuối, thông tin trình duyệt (User-Agent) | Giữ đăng nhập, cho bạn xem và đăng xuất thiết bị khác |
| Thời điểm và phiên bản điều khoản bạn đồng ý; ngày tạo, lần đăng nhập cuối; gói dịch vụ | Chứng minh sự đồng ý, vận hành dịch vụ |
| Nhật ký bảo mật (đăng ký, đăng nhập, đăng nhập sai, đổi mật khẩu…) gắn với mã số tài khoản | Phát hiện truy cập trái phép |

**Cơ sở xử lý:** sự đồng ý của bạn khi tạo tài khoản (đánh dấu ô đồng ý, hoặc bấm "Tiếp tục với Google" sau khi đọc thông báo). Tài khoản dành cho người từ đủ 16 tuổi; người dưới 16 tuổi cần cha mẹ hoặc người giám hộ đồng ý.

**Ai xem được:** chỉ quản trị viên của FastKit, khi cần vận hành, hỗ trợ hoặc xử lý vi phạm. FastKit **không bán, không cho thuê, không chia sẻ** dữ liệu tài khoản cho bên thứ ba vì mục đích quảng cáo.

**Bên thứ ba liên quan:**

- **Google** — chỉ khi bạn chọn "Tiếp tục với Google": việc đăng nhập diễn ra trên trang của Google theo chính sách của Google; FastKit chỉ nhận email (đã được Google xác minh), tên, ảnh đại diện và mã định danh tài khoản.
- **Dịch vụ gửi email** — để gửi email xác nhận và đặt lại mật khẩu, địa chỉ email và nội dung thư đi qua nhà cung cấp dịch vụ gửi thư mà FastKit sử dụng.

**Lưu trong bao lâu:**

- Dữ liệu tài khoản: đến khi bạn xoá tài khoản.
- Phiên đăng nhập: hết hạn sau 30 ngày không hoạt động.
- Link xác nhận email / đặt lại mật khẩu: hiệu lực 24 giờ / 1 giờ, bị xoá sau tối đa 7 ngày.
- Nhật ký bảo mật: 12 tháng. Bản sao email đã gửi: 90 ngày.
- Khi bạn xoá tài khoản, email, mật khẩu, phiên đăng nhập, dữ liệu đồng bộ và bản sao email gửi cho bạn bị **xoá ngay**; nhật ký bảo mật chỉ còn mã số tài khoản, không còn email. Bản sao lưu cơ sở dữ liệu (nếu có) được xoay vòng và tự xoá theo thời gian.

## 3. Cookie

FastKit **không dùng cookie quảng cáo hay theo dõi**. Chỉ có cookie **thiết yếu** sau, và chỉ khi bạn dùng tài khoản:

| Cookie | Mục đích | Thời hạn |
|---|---|---|
| `fk_sid` | Giữ trạng thái đăng nhập (mã ngẫu nhiên, JavaScript không đọc được) | 30 ngày, xoá khi đăng xuất |
| `fk_oauth` | Chống giả mạo trong lúc đăng nhập bằng Google | 10 phút |

Nếu không đăng nhập, FastKit không đặt cookie nào.

## 4. Dữ liệu lưu trên trình duyệt của bạn

Một số thông tin nhỏ được lưu trong bộ nhớ cục bộ (localStorage) của trình duyệt để tiện cho bạn. Bạn có thể xoá bất cứ lúc nào trong phần cài đặt trình duyệt:

| Thông tin | Mục đích |
|---|---|
| Giao diện sáng/tối | Ghi nhớ lựa chọn của bạn |
| Danh sách công cụ yêu thích và dùng gần đây (chỉ là mã công cụ, ví dụ "compress-image") | Hiển thị ở trang chủ, trang Yêu thích và Gần đây |
| Một số tuỳ chọn của công cụ (ví dụ độ dài mật khẩu) | Ghi nhớ thiết lập |
| Đã đóng gợi ý đổi ngôn ngữ | Không hỏi lại |
| Khi đăng nhập: tên hiển thị và thời điểm đồng bộ gần nhất | Hiện tên trên thanh đầu trang mà không cần hỏi máy chủ |

Ngoài ra:

- **Lịch sử file "Gần đây"**: khi bạn mở file trong một công cụ PDF/ảnh, trình duyệt ghi nhớ **tên file, dung lượng, loại file, công cụ đã dùng và một ảnh thu nhỏ** (tối đa 320px, chỉ với ảnh) trong IndexedDB của chính trình duyệt — **không lưu bản thân file**, không gửi lên máy chủ và **không đồng bộ theo tài khoản**. Tối đa 30 file, tự xoá sau 30 ngày. Bạn xoá từng file, xoá tất cả, hoặc tắt hẳn (tắt là xoá ngay) ở trang **Gần đây**. Nên tắt khi dùng máy tính chung.
- Khi bạn thả file ở trang chủ rồi chọn một công cụ, file được giữ **tạm thời** trong IndexedDB của chính trình duyệt để chuyển sang trang công cụ, sau đó bị xoá ngay khi trang công cụ đọc xong (hoặc tự hết hạn sau 10 phút).
- Nếu bạn dùng FastKit qua HTTPS, trình duyệt có thể lưu bộ nhớ đệm (service worker) **các tệp của website** để dùng được khi mất mạng. Bộ nhớ đệm này không chứa file, nội dung hay dữ liệu tài khoản của bạn.

## 5. Thống kê truy cập (không cookie, tự vận hành)

Để biết công cụ nào hữu ích và phát hiện lỗi, FastKit tự đếm lượt truy cập trên **chính máy chủ của mình** — không dùng Google Analytics hay dịch vụ thống kê, quảng cáo nào của bên thứ ba. Mỗi lần mở trang, trình duyệt gửi:

- đường dẫn trang (**không** gồm phần sau dấu "?" và "#"), tên miền của trang giới thiệu (ví dụ "google.com", không gồm đường dẫn);
- mã công cụ và loại thao tác khi bạn tải kết quả về hoặc sao chép (ví dụ "download") — **không** gồm file, tên file hay nội dung;
- khi trang gặp lỗi kỹ thuật: tên và thông báo lỗi đã lược bỏ mọi phần nằm trong ngoặc kép.

Máy chủ suy ra loại thiết bị, trình duyệt, hệ điều hành và ngôn ngữ trang, rồi lưu cùng một **mã khách ẩn danh** = giá trị băm của (địa chỉ IP + thông tin trình duyệt + một chuỗi ngẫu nhiên đổi mỗi ngày). Chuỗi ngẫu nhiên của ngày cũ bị xoá, nên mã này chỉ giúp đếm "số khách khác nhau trong một ngày" và **không thể** dùng để nhận ra bạn hay nối các ngày với nhau. Địa chỉ IP **không** được lưu vào thống kê, và thống kê **không** gắn với tài khoản, kể cả khi bạn đã đăng nhập.

Trình duyệt bật **Do Not Track** hoặc **Global Privacy Control** sẽ không được đếm. Bot và công cụ tự động cũng bị bỏ qua. Dữ liệu thống kê chi tiết được giữ tối đa 400 ngày.

## 6. Nhật ký máy chủ

Như mọi website, máy chủ web ghi nhật ký truy cập kỹ thuật để vận hành và chống tấn công: địa chỉ IP, thời điểm, đường dẫn trang được yêu cầu (**không ghi phần tham số sau dấu "?"**), mã phản hồi, trang giới thiệu (đã bỏ tham số) và thông tin trình duyệt (User-Agent). Nhật ký được xoay vòng hằng ngày và tự xoá sau khoảng 14 ngày. Nhật ký không chứa file hay nội dung bạn xử lý, cũng không chứa mật khẩu.

Địa chỉ IP có hành vi tấn công (ví dụ dò mật khẩu, quét lỗ hổng) có thể bị chặn tạm thời tự động.

## 7. Bảo mật

Mật khẩu được băm bằng scrypt; mã phiên và link trong email chỉ được lưu dưới dạng băm SHA-256; số lần đăng nhập sai bị giới hạn; cơ sở dữ liệu chỉ dịch vụ tài khoản đọc được. Phông chữ, thư viện xử lý và mọi tệp cần thiết đều được lưu trên chính máy chủ FastKit, không tải từ CDN bên ngoài.

**Hỗ trợ qua Zalo và email.** Nút "Nhắn Zalo" chỉ là một liên kết mở cuộc trò chuyện Zalo với tác giả — FastKit không nhúng mã hay theo dõi của Zalo vào trang. Khi bạn bấm, bạn rời FastKit và nội dung trò chuyện do Zalo xử lý theo chính sách của Zalo; thư bạn gửi tới email hỗ trợ được lưu trong hộp thư của FastKit để trả lời bạn. Đừng gửi mật khẩu hay file nhạy cảm qua Zalo hoặc email — chúng tôi không bao giờ hỏi mật khẩu của bạn.

## 8. Quyền của bạn

Bạn có quyền được biết, truy cập, chỉnh sửa, xoá dữ liệu, rút lại sự đồng ý và phản đối xử lý dữ liệu của mình. Trên trang **Tài khoản của tôi** bạn có thể tự:

- **tải toàn bộ dữ liệu** FastKit lưu về bạn (tệp JSON);
- sửa tên hiển thị, đổi mật khẩu, đăng xuất thiết bị khác;
- **xoá tài khoản vĩnh viễn** — đồng thời là cách rút lại sự đồng ý.

Với các yêu cầu khác (ví dụ khiếu nại, hỏi về nhật ký máy chủ), hãy liên hệ qua thông tin ở cuối trang; chúng tôi phản hồi trong thời hạn pháp luật quy định.

## 9. Thay đổi chính sách

Khi chính sách thay đổi, ngày "Cập nhật" ở đầu trang sẽ được cập nhật. Thay đổi ảnh hưởng tới quyền của bạn sẽ được thông báo rõ trên website **trước khi** áp dụng; nếu cần sự đồng ý mới, chúng tôi sẽ hỏi bạn.
