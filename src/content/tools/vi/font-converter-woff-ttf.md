---
title: "Chuyển WOFF sang TTF online, cài font lên máy | FastKit"
description: "Đổi font web WOFF về TTF (hoặc OTF) để cài lên Windows, macOS hay dùng trong Word, Photoshop. Giữ nguyên nét chữ. Xử lý trên trình duyệt, không tải lên."
h1: "Chuyển WOFF sang TTF"
lead: "WOFF là font dành cho website, Windows và macOS không cài trực tiếp được. Đổi về TTF/OTF để dùng trong Word, PowerPoint, Photoshop — nét chữ giữ nguyên như bản gốc."
faq:
  - q: "Sau khi đổi, tôi nhận file .ttf hay .otf?"
    a: "Tuỳ font gốc. WOFF chỉ là lớp vỏ nén quanh một font TrueType hoặc CFF. Font TrueType ra .ttf, font CFF ra .otf — cả hai đều cài được lên Windows và macOS."
  - q: "Font sau khi đổi có giống hệt bản gốc không?"
    a: "Có. WOFF nén không mất dữ liệu, công cụ giải nén từng bảng và kiểm tra đúng dung lượng khai báo, nên các bảng font giữ nguyên từng byte."
  - q: "Tải font WOFF từ website khác về rồi đổi sang TTF có được không?"
    a: "Về kỹ thuật thì được, nhưng giấy phép font web thường chỉ cho phép dùng trên website đó. Đổi định dạng không thay đổi giấy phép — chỉ dùng font bạn có quyền sử dụng."
  - q: "Cài font TTF thế nào?"
    a: "Windows: nhấp chuột phải vào file .ttf → Cài đặt. macOS: mở file và bấm Cài đặt phông chữ. Sau đó khởi động lại Word/Photoshop để thấy font mới."
---

## Cách chuyển WOFF sang TTF

1. Thả file **.woff** vào khung phía trên — **TTF / OTF** đã được chọn sẵn.
2. Bấm **Chuyển đổi**.
3. Tải file về: đuôi .ttf hoặc .otf tuỳ loại đường viền của font gốc.
4. Cài font lên máy như font bình thường.

## Vì sao không chọn được TTF hay OTF?

TTF (đường viền TrueType) và OTF (đường viền CFF) vẽ nét chữ theo hai cách khác nhau. WOFF chỉ bọc bên ngoài một trong hai loại đó, nên khi giải nén công cụ trả lại đúng loại gốc. Đổi hẳn TrueType sang CFF cần dựng lại nét chữ bằng phần mềm thiết kế font và có thể làm thay đổi chất lượng hiển thị.

Có file .woff2? Dùng [WOFF2 sang TTF](/woff2-sang-ttf). Muốn làm ngược lại cho website? Xem [TTF sang WOFF2](/ttf-sang-woff2).
