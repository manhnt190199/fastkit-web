---
title: "Chuyển đổi âm thanh MP3, M4A, WAV, OGG online | FastKit"
description: "Đổi file âm thanh MP3, M4A, WAV, OGG, OPUS, FLAC qua lại ngay trên trình duyệt: chọn bitrate, gộp mono, chuyển nhiều file một lúc. File không bị tải lên."
h1: "Chuyển đổi âm thanh"
lead: "File ghi âm không mở được trên loa, ô tô hay phần mềm cần dùng? Chọn một hoặc nhiều file, chọn định dạng đích và tải kết quả về — mọi bước chạy ngay trên máy bạn."
faq:
  - q: "Nên chọn định dạng nào?"
    a: "MP3 mở được ở gần như mọi nơi. M4A (AAC) gọn và hợp với iPhone. OGG (Opus) cho file nhỏ nhất ở cùng chất lượng nhưng thiết bị cũ có thể không đọc được. WAV không nén, dùng khi cần chỉnh sửa tiếp hoặc phần mềm chỉ nhận WAV."
  - q: "Chuyển đổi có làm giảm chất lượng không?"
    a: "Mỗi lần mã hoá sang định dạng nén (MP3, AAC, Opus) đều mất một chút chi tiết. Chọn bitrate 192–320 kbps cho nhạc để khó nghe ra khác biệt. Chuyển ngược từ MP3 sang WAV không khôi phục được phần đã mất."
  - q: "File có bị gửi lên máy chủ không?"
    a: "Không. File được đọc và mã hoá ngay trong trình duyệt của bạn bằng WebCodecs và bộ mã hoá MP3 LAME chạy bằng WebAssembly. Không có gì được tải lên."
  - q: "Vì sao nút M4A hoặc OGG bị mờ?"
    a: "Hai định dạng này cần bộ mã hoá AAC/Opus có sẵn trong trình duyệt. Một số trình duyệt hoặc hệ điều hành chưa có, khi đó hãy chọn MP3 hoặc WAV, hoặc mở trang bằng Chrome, Edge, Firefox hay Safari bản mới."
  - q: "Có giới hạn dung lượng không?"
    a: "Mỗi lần chọn tối đa 20 file, mỗi file đến 1 GB. File được đọc dần nhưng kết quả nằm trong bộ nhớ trình duyệt cho tới khi tải về, nên trên điện thoại hãy chuyển từng ít file."
  - q: "Chuyển được file nhạc mua trên iTunes không?"
    a: "Chỉ với file không có DRM. Bài hát có khoá bản quyền (thường là .m4p) không giải mã được trong trình duyệt."
---

## Cách chuyển đổi âm thanh

1. Kéo thả một hoặc nhiều file (MP3, M4A, AAC, WAV, OGG, OPUS, FLAC hoặc WEBM chỉ có tiếng) vào khung phía trên. Mỗi file hiện thời lượng, codec và tần số lấy mẫu.
2. Chọn định dạng ở mục **Chuyển sang**.
3. Với MP3, M4A, OGG: chọn **bitrate**. 64–128 kbps đủ cho giọng nói, 192–320 kbps cho nhạc.
4. Tuỳ chọn: **gộp mono** cho ghi âm giọng nói (kết hợp bitrate 64–96 kbps để file nhỏ mà vẫn rõ lời; với WAV, mono nhỏ bằng một nửa), hoặc đổi **tần số lấy mẫu** sang 44,1/48 kHz khi phần mềm yêu cầu.
5. Bấm **Chuyển đổi**, nghe thử ngay trên trang rồi tải từng file hoặc cả gói .zip.

## Chọn định dạng nào cho việc gì

| Định dạng | Phù hợp khi | Lưu ý |
|---|---|---|
| MP3 | Gửi cho người khác, chép vào USB nghe trên ô tô, loa | Phổ biến nhất |
| M4A (AAC) | Dùng trên iPhone, iTunes, Android | Cần trình duyệt có bộ mã hoá AAC |
| OGG (Opus) | Web, game, ghi âm giọng nói cần file nhỏ | Máy nghe nhạc cũ có thể không đọc được |
| WAV | Chỉnh sửa trong phần mềm âm thanh, ghi đĩa CD | Không nén, file lớn |

Khi codec bên trong đã đúng loại cần dùng (ví dụ file .aac sang M4A), công cụ chỉ đóng gói lại, không mã hoá lại nên rất nhanh và giữ nguyên chất lượng.

## Giới hạn cần biết

- Việc giải mã dùng WebCodecs. Trên trình duyệt chưa hỗ trợ (ví dụ Safari đời cũ), công cụ dùng cách dự phòng và chỉ xuất được MP3/WAV cho file đến 200 MB.
- File có DRM, file hỏng hoặc codec hiếm (như AC-3) có thể không đọc được.
- Cần lấy tiếng từ video? Dùng [Tách âm thanh từ video](/tach-am-thanh-tu-video). Muốn đổi định dạng video, xem [Chuyển đổi video](/chuyen-doi-video).
