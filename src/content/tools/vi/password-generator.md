---
title: "Tạo mật khẩu mạnh ngẫu nhiên, an toàn | FastKit"
description: "Tạo mật khẩu mạnh dài 8–128 ký tự với chữ hoa, chữ thường, số, ký hiệu, loại ký tự dễ nhầm. Sinh ngay trên máy bạn, không gửi đi, không lưu lại."
h1: "Tạo mật khẩu mạnh ngẫu nhiên"
lead: "Tạo một hoặc nhiều mật khẩu ngẫu nhiên khó đoán, kèm đánh giá độ mạnh theo entropy. Mật khẩu được sinh ngay trong trình duyệt, không ai khác nhìn thấy."
faq:
  - q: "Mật khẩu có được gửi đi hay lưu lại ở đâu không?"
    a: "Không. Mật khẩu được tạo bằng JavaScript ngay trên thiết bị của bạn, không gửi lên máy chủ, không ghi vào bộ nhớ trình duyệt. Công cụ chỉ nhớ tuỳ chọn như độ dài, loại ký tự; đóng trang là mật khẩu biến mất."
  - q: "Mật khẩu sinh ra có thật sự ngẫu nhiên?"
    a: "Có. Công cụ dùng crypto.getRandomValues — bộ sinh số ngẫu nhiên an toàn mật mã của trình duyệt — và kỹ thuật loại bỏ độ lệch, nên mọi ký tự trong bộ đã chọn có cơ hội xuất hiện như nhau. Không dùng Math.random."
  - q: "Entropy là gì, bao nhiêu bit thì đủ mạnh?"
    a: "Entropy đo số khả năng kẻ tấn công phải thử, tính bằng độ dài × log2(số ký tự có thể dùng). Công cụ xếp loại dưới 50 bit là Yếu, 50–69 Trung bình, 70–99 Mạnh, từ 100 bit là Rất mạnh. Mật khẩu 16 ký tự đủ 4 nhóm đạt khoảng 100 bit."
  - q: "Vì sao nên loại ký tự dễ nhầm?"
    a: "Các ký tự I, l, 1, |, O, 0, o trông giống nhau ở nhiều phông chữ. Loại chúng giúp đọc, chép tay hoặc đọc qua điện thoại không bị sai, đổi lại entropy giảm nhẹ."
  - q: "Mật khẩu có luôn đủ các loại ký tự tôi chọn không?"
    a: "Có. Nếu một mật khẩu thiếu nhóm nào, công cụ bỏ nó và sinh lại từ đầu, thay vì chèn ký tự vào vị trí cố định. Cách này đảm bảo đủ nhóm mà vẫn giữ phân phối ngẫu nhiên đều."
---

## Cách dùng

1. Kéo thanh **Độ dài** hoặc nhập số ký tự (8–128). Nên dùng từ 16 ký tự trở lên.
2. Chọn **loại ký tự**: chữ hoa, chữ thường, chữ số, ký hiệu. Phải giữ ít nhất một loại.
3. Bật **Loại ký tự dễ nhầm** nếu bạn cần đọc hoặc gõ lại mật khẩu bằng tay.
4. Nhập **số mật khẩu** muốn tạo (1–50). Danh sách tự cập nhật khi đổi tuỳ chọn; bấm **Tạo mật khẩu mới** để sinh bộ khác.
5. Bấm **Sao chép** cạnh từng mật khẩu, hoặc **Sao chép tất cả**.

## Thế nào là mật khẩu mạnh?

- **Dài**: mỗi ký tự thêm vào làm số khả năng tăng lên nhiều lần, hiệu quả hơn thêm ký hiệu lạ.
- **Ngẫu nhiên thật sự**: không dựa trên tên, ngày sinh, số điện thoại hay từ trong từ điển.
- **Không dùng lại**: mỗi tài khoản một mật khẩu riêng, để một trang bị lộ không kéo theo các trang khác.

## Lời khuyên an toàn

- Lưu mật khẩu trong trình quản lý mật khẩu thay vì ghi chú, tin nhắn hay bảng tính.
- Bật xác thực hai lớp cho email, ngân hàng và mạng xã hội.
- Bộ ký hiệu không gồm dấu nháy, backtick, dấu gạch chéo ngược và dấu cách để mật khẩu dán vào dòng lệnh, file cấu hình không bị lỗi. Nếu một trang web không chấp nhận ký hiệu, hãy tắt nhóm ký hiệu và tăng độ dài.
- Cần mã định danh duy nhất thay vì mật khẩu? Dùng [Tạo UUID](/tao-uuid).
