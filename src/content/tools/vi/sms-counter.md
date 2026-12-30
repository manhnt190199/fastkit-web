---
title: "Đếm ký tự SMS, số tin nhắn có dấu, không dấu | FastKit"
description: "Đếm ký tự và số tin SMS, nhận biết tin GSM-7 (160 ký tự) hay Unicode UCS-2 (70 ký tự) khi có dấu tiếng Việt. Chỉ ra ký tự gây tốn tin, gợi ý bản không dấu."
h1: "Đếm ký tự SMS"
lead: "Biết ngay tin nhắn dài bao nhiêu ký tự, bị tách thành mấy tin và ký tự nào khiến tin chuyển sang bảng mã Unicode tốn gấp đôi."
faq:
  - q: "Vì sao tin nhắn có dấu chỉ được 70 ký tự?"
    a: "Tin không dấu dùng bảng mã GSM-7, mỗi ký tự 7 bit nên một tin chứa 160 ký tự. Chỉ cần một chữ có dấu như “ạ”, “ố” là cả tin phải chuyển sang UCS-2, mỗi ký tự 16 bit, nên một tin chỉ còn 70 ký tự."
  - q: "Vì sao tin ghép chỉ được 153 hoặc 67 ký tự mỗi tin?"
    a: "Khi tin dài hơn một tin, mỗi phần phải dành chỗ cho phần đầu (UDH) để máy nhận ghép lại đúng thứ tự. Phần này chiếm 7 ký tự GSM-7 hoặc 3 ký tự UCS-2."
  - q: "Ký tự nào tính là 2 trong tin không dấu?"
    a: "Các ký tự thuộc bảng mở rộng GSM: ^ { } [ ] ~ \\ | và €. Mỗi ký tự cần thêm một ký tự thoát (ESC) nên tính 2."
  - q: "Emoji tính mấy ký tự?"
    a: "Emoji buộc tin chuyển sang UCS-2 và thường chiếm 2 đơn vị (một cặp surrogate UTF-16), nên một tin 70 đơn vị chỉ chứa khoảng 35 emoji."
  - q: "Số tin trên công cụ có khớp chính xác với nhà mạng không?"
    a: "Công cụ tính theo chuẩn GSM 03.38. Một số nhà mạng, dịch vụ SMS brandname có thể tự chuyển ký tự hoặc tính phí khác, nên hãy xem đây là con số tham khảo."
---

## Cách dùng

1. Gõ hoặc dán nội dung tin nhắn vào ô nhập.
2. Xem **bảng mã**, số ký tự, số đơn vị tính, **số tin nhắn** và số ký tự còn lại trong tin cuối — tất cả cập nhật khi bạn gõ.
3. Nếu tin bị chuyển sang UCS-2, công cụ liệt kê và tô đậm các ký tự gây ra điều đó.
4. Bật **Xem bản không dấu** để có ngay phiên bản bỏ dấu, kèm số tin mới và nút sao chép.

## GSM-7 và UCS-2 khác nhau thế nào?

| Bảng mã | 1 tin | Mỗi phần khi ghép |
|---|---|---|
| GSM-7 (không dấu) | 160 ký tự | 153 ký tự |
| UCS-2 (Unicode) | 70 ký tự | 67 ký tự |

Bảng GSM-7 có chữ Latin không dấu, chữ số, dấu câu thông dụng và vài chữ có dấu kiểu châu Âu như à, é, ü. Hầu hết chữ tiếng Việt có dấu (ạ, ơ, ư, đ…) không nằm trong bảng này.

## Lưu ý

- Khi tin ghép, một ký tự 2 đơn vị không bị cắt đôi giữa hai phần, nên số tin có thể nhiều hơn phép chia đơn giản.
- Gửi tin chăm sóc khách hàng số lượng lớn, bản không dấu thường giúp giảm số tin đáng kể.
- Cần bỏ dấu cả đoạn văn dài? Dùng [Bỏ dấu tiếng Việt](/bo-dau-tieng-viet) hoặc đếm từ bằng [Đếm từ, ký tự](/dem-tu).
