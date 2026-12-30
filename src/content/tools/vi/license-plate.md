---
title: "Xem phong thủy biển số xe, bói biển số | FastKit"
description: "Dịch biển số xe theo quẻ Kinh Dịch Mai Hoa, tính tổng nút, âm dương, ngũ hành hợp mệnh chủ xe, nhận mẫu số đẹp và tra mã tỉnh đăng ký sau sáp nhập."
h1: "Xem phong thủy biển số xe"
lead: "Gõ biển số ô tô hoặc xe máy theo bất kỳ cách viết nào để xem tỉnh đăng ký, quẻ chủ và quẻ biến của dãy số, số nút, cân bằng âm dương và mức hợp với mệnh của chủ xe."
faq:
  - q: "Tổng nút biển số tính thế nào?"
    a: "Cộng tất cả chữ số trên biển rồi lấy hàng đơn vị; nếu bằng 0 thì tính là 10 nút. Ví dụ 30A-123.45: 3 + 0 + 1 + 2 + 3 + 4 + 5 = 18, được 8 nút. Có nơi chỉ cộng dãy số cuối, công cụ cho phép chuyển giữa hai cách."
  - q: "Quẻ Kinh Dịch của biển số lập ra sao?"
    a: "Lấy dãy số đăng ký 4–5 số, chia đôi (nửa đầu ít hơn khi số lẻ). Tổng nửa đầu chia 8 lấy dư ra quẻ thượng, tổng nửa sau ra quẻ hạ, tổng tất cả chia 6 lấy dư ra hào động. Đổi hào động được quẻ biến."
  - q: "Biển số 51G12345 là 51G-123.45 hay 51G1-2345?"
    a: "Khi viết liền, công cụ ưu tiên đọc dãy 5 số (51G-123.45) và ghi chú cách đọc còn lại. Nếu là xe máy seri G1, hãy gõ có dấu cách: 51G1 2345."
  - q: "Mã tỉnh trên biển số có đổi sau sáp nhập không?"
    a: "Biển số vẫn giữ mã tỉnh cũ. Từ 1/7/2025 cả nước còn 34 tỉnh/thành, nên công cụ ghi thêm tỉnh/thành hiện nay cho các mã thuộc tỉnh đã sáp nhập, ví dụ mã 61 Bình Dương nay thuộc TP Hồ Chí Minh."
  - q: "Biển số xấu có nên đổi không?"
    a: "Biển số được cấp ngẫu nhiên và việc đổi phải theo quy định của cơ quan đăng ký. Kết quả ở đây là quan niệm dân gian, chỉ để tham khảo."
---

## Cách dùng

1. Gõ biển số theo cách bạn quen: `30A-123.45`, `29-B1 678.90`, `51G12345`, `30k1 12345`. Chữ thường tự đổi thành chữ hoa, dấu gạch, dấu chấm, khoảng trắng được bỏ qua.
2. Nếu muốn so ngũ hành với mệnh, nhập thêm năm sinh của chủ xe (không bắt buộc).
3. Xem tỉnh đăng ký, quẻ Kinh Dịch, số nút, âm dương và các mẫu số đẹp. Bấm **Chỉ tính dãy số cuối** nếu muốn tính nút theo dãy số đăng ký.

## Cách đọc biển số

Biển số gồm 2 số mã tỉnh, seri 1–2 chữ cái (xe máy thường kèm 1 chữ số, như B1, K1) và dãy số đăng ký 4 hoặc 5 số.

## Phương pháp tính

- **Quẻ chủ, quẻ biến** (Mai Hoa Dịch Số) tính trên dãy số đăng ký. Số Tiên thiên: 1 Càn (Trời), 2 Đoài (Đầm), 3 Ly (Lửa), 4 Chấn (Sấm), 5 Tốn (Gió), 6 Khảm (Nước), 7 Cấn (Núi), 8 Khôn (Đất). Ví dụ 123.45: nửa đầu 1 + 2 = 3 → Ly; nửa sau 3 + 4 + 5 = 12, chia 8 dư 4 → Chấn; quẻ Hỏa Lôi Phệ Hạp. Tổng 15 chia 6 dư 3 → hào 3 động, quẻ biến Thuần Ly.
- **Tổng nút**: tổng chữ số, lấy hàng đơn vị (0 tính là 10).
- **Âm dương**: số lẻ là dương, số chẵn là âm; chênh lệch không quá 1 được xem là cân bằng.
- **Ngũ hành**: hành của số nút theo Hà Đồ (1-6 Thủy, 2-7 Hỏa, 3-8 Mộc, 4-9 Kim, 5-0 Thổ) so với mệnh nạp âm của chủ xe: sinh mệnh là tốt, cùng hành là khá, mệnh khắc nó hoặc mệnh sinh nó là bình, khắc mệnh là kém.
- **Mẫu số**: tứ quý, ngũ quý, tam hoa, sảnh tiến, số gánh (ABA, ABBA), số lặp (ABAB), số kép (AABB), lộc phát 68/86, thần tài 39/79, ông địa 38/78 ở cuối dãy.

Xem thêm [Xem phong thủy số điện thoại](/xem-so-dien-thoai), [Xem cung mệnh](/xem-cung-menh) và [chọn ngày mua xe](/xem-ngay-mua-xe).

Lưu ý: kết quả theo quan niệm dân gian, chỉ để tham khảo.
