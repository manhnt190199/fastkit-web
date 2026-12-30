---
title: "Chuyển WOFF2 sang TTF online, giải nén font web | FastKit"
description: "Đổi font WOFF2 về TTF hoặc OTF để cài lên máy tính, dùng trong Word, Canva bản máy, Photoshop. Dựng lại đầy đủ bảng glyph. Xử lý trên trình duyệt."
h1: "Chuyển WOFF2 sang TTF"
lead: "WOFF2 là định dạng font web nén mạnh nhất, nhưng không cài được lên Windows hay macOS. Giải nén về TTF/OTF ngay trên trình duyệt để dùng trong phần mềm văn phòng và thiết kế."
faq:
  - q: "Đổi WOFF2 sang TTF có mất chất lượng không?"
    a: "Không. WOFF2 nén không mất dữ liệu nét chữ. Bảng glyph được lưu ở dạng biến đổi để nén tốt hơn; công cụ dựng lại bảng glyph TrueType chuẩn theo đặc tả W3C, hình dạng chữ giữ nguyên."
  - q: "Kết quả là .ttf hay .otf?"
    a: "Theo font gốc: đường viền TrueType ra .ttf, đường viền CFF ra .otf. Công cụ không tự đổi TrueType sang CFF hay ngược lại."
  - q: "Trình duyệt cũ có đổi được không?"
    a: "Được. Nếu trình duyệt không có bộ giải nén Brotli sẵn, công cụ dùng bộ giải nén viết bằng JavaScript nên vẫn đổi được, chỉ chậm hơn một chút."
  - q: "File .ttc hoặc WOFF2 chứa nhiều font thì sao?"
    a: "Bộ sưu tập font (TTC) chưa được hỗ trợ; công cụ sẽ báo lỗi rõ ràng thay vì tạo file hỏng."
  - q: "Lấy font WOFF2 từ website khác về dùng có được không?"
    a: "Hãy kiểm tra giấy phép. Đổi định dạng không thay đổi giấy phép; nhiều font web chỉ được dùng trên website đã mua bản quyền. Font mã nguồn mở (như OFL) thường cho phép dùng tự do."
---

## Cách chuyển WOFF2 sang TTF

1. Thả file **.woff2** vào khung phía trên — **TTF / OTF** đã được chọn sẵn.
2. Bấm **Chuyển đổi**.
3. Xem tên font, kiểu chữ, số glyph rồi tải file về.
4. Cài font: Windows nhấp chuột phải → *Cài đặt*; macOS mở file → *Cài đặt phông chữ*.

## WOFF2 khác WOFF thế nào

WOFF2 dùng nén Brotli và sắp xếp lại bảng glyph để nén tốt hơn, nên thường nhỏ hơn WOFF đáng kể. Vì vậy đổi WOFF2 về TTF không chỉ là giải nén: công cụ phải dựng lại bảng glyph, bảng vị trí glyph và (nếu có) bảng độ rộng ký tự theo đúng đặc tả — tất cả chạy trên máy bạn.

Có file .woff? Dùng [WOFF sang TTF](/woff-sang-ttf). Cần đủ các định dạng? Xem [Chuyển đổi font](/chuyen-doi-font).
