---
title: "Chuyển hệ cơ số: nhị phân, thập lục phân, bù hai | FastKit"
description: "Đổi số giữa hệ nhị phân, bát phân, thập phân, thập lục phân và hệ bất kỳ từ 2 đến 36. Hỗ trợ số âm, số rất lớn, bù hai 8/16/32/64 bit. Miễn phí."
h1: "Chuyển đổi hệ cơ số"
lead: "Nhập một số ở hệ bất kỳ, xem ngay giá trị ở hệ 2, 8, 10, 16 và hệ tuỳ chọn, kèm mẫu bit bù hai cho số nguyên 8, 16, 32, 64 bit."
faq:
  - q: "Có chuyển được số rất lớn không?"
    a: "Có. Công cụ tính bằng số nguyên không giới hạn (BigInt) nên số dài hàng trăm chữ số vẫn chính xác tuyệt đối, không bị làm tròn như khi tính bằng số thực."
  - q: "Bù hai (two's complement) là gì?"
    a: "Là cách máy tính lưu số nguyên có dấu: số âm được biểu diễn bằng 2^n trừ đi giá trị tuyệt đối. Ví dụ −1 trong 8 bit là 11111111 (FF). Bảng bù hai cho biết mẫu bit và cách đọc nó như số có dấu hoặc không dấu."
  - q: "Nhập số có tiền tố 0x, 0b được không?"
    a: "Được, khi chọn đúng hệ: 0x cho hệ 16, 0b cho hệ 2, 0o cho hệ 8. Dấu cách và dấu gạch dưới giữa các chữ số được bỏ qua, nên 1010_1010 hay FF FF đều hợp lệ."
  - q: "Hệ 36 dùng những chữ số nào?"
    a: "Các chữ số 0–9 rồi đến chữ a–z, tổng cộng 36 ký hiệu. Chữ hoa hay thường đều được chấp nhận khi nhập."
---

## Cách dùng

1. Nhập số vào ô **Số cần chuyển**, có thể có dấu `-` ở đầu.
2. Chọn **Hệ của số nhập vào**: 2, 8, 10, 16 hoặc **Khác** (2–36).
3. Xem kết quả ở hệ nhị phân, bát phân, thập phân, thập lục phân và **Hệ tuỳ chọn**. Bấm **Sao chép** cạnh từng dòng.
4. Bật **Gom nhóm chữ số** để dễ đọc (nhị phân, hex theo nhóm 4; thập phân theo nhóm 3). Nút sao chép luôn lấy số không có dấu phân cách.

## Bảng bù hai đọc thế nào?

Với mỗi độ rộng 8, 16, 32, 64 bit, công cụ hiển thị mẫu bit, dạng hex và hai cách đọc mẫu bit đó. Ví dụ nhập `200`: trong 8 bit, mẫu `1100 1000` là 200 nếu đọc không dấu nhưng là −56 nếu đọc có dấu. Nhập `-1` sẽ thấy `FF`, `FFFF`, `FFFFFFFF`… Số không vừa độ rộng nào sẽ được ghi rõ.

Mẹo: muốn biết giá trị có dấu của một mẫu hex như `FFFE`, hãy chọn hệ 16, nhập `FFFE` rồi đọc cột **Có dấu** ở dòng 16 bit (−2).

## Lưu ý

- Chỉ hỗ trợ số nguyên, chưa hỗ trợ phần thập phân.
- Đầu vào tối đa 4.096 chữ số.
- Muốn đổi sang số La Mã? Dùng [Đổi số La Mã](/so-la-ma). Cần mã màu hex sang RGB? Dùng [Chuyển mã màu](/chuyen-ma-mau).
