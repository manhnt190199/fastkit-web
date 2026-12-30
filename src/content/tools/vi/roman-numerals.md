---
title: "Đổi số La Mã sang số thường và ngược lại | FastKit"
description: "Chuyển số thường sang số La Mã (1–3999) và đọc số La Mã ra số, có giải thích từng phần như M + CM + XC + IV. Báo lỗi khi viết sai chuẩn."
h1: "Đổi số La Mã"
lead: "Nhập số thường hoặc số La Mã, công cụ tự nhận biết chiều chuyển đổi, cho kết quả ngay và giải thích cách đọc từng phần."
faq:
  - q: "Số La Mã lớn nhất là bao nhiêu?"
    a: "Với 7 ký hiệu chuẩn I, V, X, L, C, D, M, số lớn nhất viết được là MMMCMXCIX = 3999. Số lớn hơn cần ký hiệu gạch ngang phía trên (nhân 1000), không thuộc cách viết chuẩn nên công cụ không hỗ trợ."
  - q: "Vì sao IIII hay IC bị báo sai?"
    a: "Theo quy tắc chuẩn, một ký hiệu không lặp quá 3 lần (4 viết là IV) và chỉ được đặt I trước V, X; X trước L, C; C trước D, M. Vì vậy 99 phải viết là XCIX chứ không phải IC."
  - q: "Có số 0 hay số âm trong hệ La Mã không?"
    a: "Không. Hệ La Mã không có ký hiệu cho số 0 và số âm, nên công cụ chỉ nhận số nguyên từ 1 đến 3999."
  - q: "Gõ chữ thường như mcmxciv có được không?"
    a: "Được. Công cụ không phân biệt chữ hoa, chữ thường và tự bỏ khoảng trắng ở hai đầu."
---

## Cách dùng

1. Gõ một số (VD **2026**) hoặc một số La Mã (VD **MCMXCIV**) vào ô nhập.
2. Công cụ tự nhận biết chiều chuyển đổi và hiện kết quả ngay.
3. Xem phần **Cách đọc** để biết số được ghép từ những ký hiệu nào, rồi bấm **Sao chép**.

## Quy tắc viết số La Mã

Hệ La Mã dùng 7 ký hiệu: I = 1, V = 5, X = 10, L = 50, C = 100, D = 500, M = 1000. Số được viết từ lớn đến nhỏ và cộng lại, ví dụ VIII = 5 + 1 + 1 + 1 = 8.

Khi một ký hiệu nhỏ đứng **trước** ký hiệu lớn hơn thì lấy ký hiệu lớn trừ đi. Chỉ có 6 cặp trừ hợp lệ: IV (4), IX (9), XL (40), XC (90), CD (400), CM (900). Nhờ vậy 1994 được viết là M + CM + XC + IV = MCMXCIV.

Số La Mã vẫn hay gặp trong đánh số chương, mục của văn bản, thế kỷ (thế kỷ XXI), mặt đồng hồ hay số thứ tự sự kiện.

## Lưu ý

- Công cụ kiểm tra chặt: số La Mã phải viết đúng dạng chuẩn duy nhất. Dạng như IIII trên một số mặt đồng hồ sẽ bị báo không chuẩn.
- Số thường có thể gõ kèm dấu chấm ngăn cách nghìn (VD 1.994).
- Cần đọc số tiền thành chữ tiếng Việt? Dùng [Đọc số thành chữ](/doc-so-thanh-chu).
