---
title: "Đồng hồ bấm giờ, hẹn giờ, Pomodoro online | FastKit"
description: "Đồng hồ bấm giờ có ghi vòng (lap), hẹn giờ đếm ngược với nút chọn nhanh, Pomodoro 25/5 tuỳ chỉnh; có chuông và thông báo, vẫn chạy đúng khi chuyển tab."
h1: "Đồng hồ bấm giờ và hẹn giờ"
lead: "Bấm giờ chạy bộ, thuyết trình, nấu ăn hay học tập theo phương pháp Pomodoro ngay trên trình duyệt, không cần cài ứng dụng."
faq:
  - q: "Chuyển sang tab khác thì đồng hồ có bị chậm không?"
    a: "Không. Thời gian được tính từ mốc bắt đầu bằng performance.now(), không cộng dồn theo nhịp hẹn giờ, nên dù trình duyệt làm chậm tab ẩn thì số giây vẫn đúng. Tiêu đề tab hiển thị thời gian còn lại."
  - q: "Vì sao không nghe chuông?"
    a: "Hãy bật “Chuông báo khi hết giờ”, bấm “Nghe thử” và kiểm tra âm lượng máy. Trình duyệt chỉ cho phát âm thanh sau khi bạn đã bấm một nút trên trang, nên chuông được chuẩn bị khi bạn bấm Bắt đầu."
  - q: "Phương pháp Pomodoro là gì?"
    a: "Làm việc tập trung 25 phút rồi nghỉ ngắn 5 phút; sau 4 phiên thì nghỉ dài 15–30 phút. Bạn có thể đổi thời lượng từng giai đoạn trong phần cài đặt."
  - q: "Trang có xin quyền thông báo không?"
    a: "Chỉ khi bạn tự đánh dấu ô “Thông báo của trình duyệt khi hết giờ”. Thông báo hữu ích khi bạn đang làm việc ở cửa sổ khác."
---

## Cách dùng

1. **Bấm giờ**: bấm *Bắt đầu*, bấm *Vòng* để ghi lại thời gian từng vòng, *Tạm dừng* rồi *Tiếp tục* hoặc *Đặt lại*. Có thể sao chép bảng các vòng.
2. **Hẹn giờ**: nhập giờ, phút, giây (hoặc chọn nhanh 1, 3, 5, 10, 15, 30, 60 phút) rồi bấm *Bắt đầu*. Khi hết giờ, trang báo “Hết giờ!”, phát chuông và gửi thông báo nếu bạn cho phép.
3. **Pomodoro**: bấm *Bắt đầu* cho phiên tập trung; trang tự chuyển sang nghỉ ngắn / nghỉ dài và đếm số phiên đã hoàn thành.

## Cách đồng hồ giữ đúng giờ

Thay vì cộng thêm 1 giây sau mỗi lần hẹn giờ (dễ bị trôi khi máy bận hoặc tab bị ẩn), công cụ lưu **mốc bắt đầu** và tính *thời gian đã trôi = bây giờ − mốc bắt đầu + phần đã tích luỹ*. Bộ đếm ngược lưu **mốc kết thúc**, thời gian còn lại = mốc kết thúc − bây giờ. Chuông được lên lịch trước bằng WebAudio đúng thời điểm kết thúc.

## Lưu ý

- Giữ tab mở và không tắt tiếng máy để nghe chuông. Nếu máy tính ngủ hoặc điện thoại khoá màn hình lâu, trình duyệt có thể tạm dừng trang.
- Trang chỉ ghi nhớ tuỳ chọn (thời gian hẹn, cấu hình Pomodoro, bật chuông); không lưu dữ liệu nào khác.
- Cần đếm số ngày giữa hai mốc? Dùng [Tính ngày](/tinh-ngay).
