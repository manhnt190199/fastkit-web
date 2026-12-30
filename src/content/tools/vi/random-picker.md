---
title: "Bốc thăm ngẫu nhiên, quay số, chia nhóm | FastKit"
description: "Bốc thăm trúng thưởng từ danh sách tên, quay số trong khoảng, chia lớp thành nhóm đều nhau, xáo trộn thứ tự. Công bằng, không lưu danh sách."
h1: "Bốc thăm ngẫu nhiên"
lead: "Dán danh sách tên để chọn người trúng thưởng, chia nhóm thuyết trình hay xếp thứ tự lên bảng; hoặc quay một con số bất kỳ trong khoảng bạn chọn."
faq:
  - q: "Kết quả có thật sự ngẫu nhiên và công bằng không?"
    a: "Công cụ dùng crypto.getRandomValues — bộ sinh số ngẫu nhiên mật mã có sẵn trong trình duyệt — kèm kỹ thuật loại bỏ độ lệch, nên mỗi mục có xác suất như nhau. Không dùng Math.random."
  - q: "Danh sách tên có bị lưu hay gửi đi không?"
    a: "Không. Mọi thứ chạy trên trình duyệt của bạn; trang chỉ ghi nhớ tuỳ chọn (số người trúng, chế độ…), không lưu danh sách tên."
  - q: "Làm sao bốc nhiều vòng mà người đã trúng không trúng lại?"
    a: "Bật “Không lặp lại” và “Loại người đã trúng khỏi danh sách sau mỗi lượt”. Sau mỗi lần bốc, tên người trúng được xoá khỏi ô danh sách."
  - q: "Chia nhóm có đều không?"
    a: "Danh sách được xáo trộn rồi chia lần lượt, nên sĩ số các nhóm chênh nhau tối đa 1 người. Bạn có thể chọn theo số nhóm hoặc số người mỗi nhóm."
---

## Cách dùng

1. Chọn chế độ: **Chọn người trúng**, **Quay số**, **Chia nhóm** hoặc **Xáo trộn**.
2. Dán danh sách, mỗi dòng một tên (hoặc một dòng, ngăn cách bằng dấu phẩy). Có thể bỏ tên trùng.
3. Nhập số người trúng, khoảng số hay số nhóm rồi bấm **Bốc thăm**. Kết quả hiện sau hiệu ứng quay ngắn — nếu máy bạn bật chế độ giảm chuyển động, kết quả hiện ngay.
4. Bấm **Sao chép kết quả** để dán vào nhóm chat hoặc biên bản.

## Cách bốc thăm hoạt động

- **Chọn n người không lặp**: xáo trộn Fisher–Yates một phần rồi lấy n vị trí đầu, mỗi tổ hợp có xác suất như nhau.
- **Quay số trong khoảng [a, b]**: mỗi số nguyên từ a đến b (gồm cả hai đầu) có xác suất 1 ÷ (b − a + 1).
- **Chia nhóm**: xáo trộn cả danh sách, rồi xếp lần lượt người 1 vào nhóm 1, người 2 vào nhóm 2…

## Lưu ý

- Với các chương trình có giải thưởng lớn, nên bốc thăm công khai, quay màn hình và lưu lại kết quả.
- Cần chuỗi ngẫu nhiên để làm mật khẩu? Dùng [Tạo mật khẩu](/tao-mat-khau). Chia tiền sau buổi liên hoan: [Chia tiền nhóm](/chia-tien-nhom).
