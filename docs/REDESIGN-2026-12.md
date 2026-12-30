# FastKit — Báo cáo UI/UX và phương án redesign (12/2026)

> Phạm vi: toàn bộ khung giao diện dùng chung (header, footer, trang chủ, trang danh mục, trang công cụ,
> trang tĩnh, Gần đây/Yêu thích, tài khoản, 404) và các thành phần dùng trong 108 công cụ (nút, ô nhập,
> thẻ, vùng thả file, thông báo).
> Đánh giá dựa trên mã nguồn và HTML đang phục vụ tại fastkit.vn. Chưa xem bằng trình duyệt thật vì máy chủ
> không có trình duyệt; các nhận định về bố cục trên điện thoại được suy ra từ kích thước trong CSS.

---

## 1. Đánh giá hiện trạng

### Tổng thể

| Hạng mục | Nhận xét |
|---|---|
| Visual | Toàn site phủ một tông cam đào: nền thẻ `#FFFAF5`, viền `#F2D8C4`, chữ phụ màu nâu `#6A5143`. Nền, thẻ và khối hero gần cùng màu nên các lớp không tách nhau rõ, cảm giác "ấm nhưng đục". Sáu danh mục dùng sáu màu bão hoà (hồng, tím, xanh dương, vàng, xám, xanh lá) cạnh màu cam thương hiệu, nên trang chủ nhiều màu. |
| Typography | Nunito là font tròn, thân thiện nhưng mang cảm giác "trẻ con / blog" hơn là sản phẩm phần mềm. Tiêu đề dùng độ đậm 800 khá nhiều, nên mọi thứ đều nặng và không có điểm nhấn. |
| UI | Hệ thống class tốt (`btn-*`, `field`, `card`, `alert-*`, `seg`), được dùng nhất quán trong các công cụ (khoảng 130 thẻ `card`, 110 ô `field`, 230 nút). Nhờ vậy đổi giao diện ở một chỗ là cả 108 công cụ thay đổi theo. |
| UX | Có tìm kiếm Ctrl K, thả file để được gợi ý công cụ, Yêu thích, Gần đây. Chức năng mạnh nhưng phần đầu trang chủ xếp 5 khối liên tiếp, và trang công cụ đẩy vùng thao tác xuống dưới một khối tiêu đề lớn. |
| Responsive | Header trên điện thoại có 6 phần tử: logo 125px và 5 nút 44px, tổng khoảng 345px, trong khi màn hình 360px chỉ còn 328px sau khi trừ lề. Nhiều khả năng bị chật hoặc tràn trên máy nhỏ. Chip danh mục trên điện thoại xuống 3–4 dòng. Nút Zalo dạng viên thuốc cố định góc dưới có thể che nút Tải xuống của công cụ. |
| Branding | Logo đẹp, slogan rõ. Màu cam `#C2410C` của nút ngả gạch nung, khác màu cam `#EA580C` của logo. |
| Chuyển đổi | Ở đây chuyển đổi nghĩa là người dùng mở được công cụ và hoàn thành việc. H1 trang chủ là slogan "Nhanh chóng. Miễn phí. Riêng tư." nên không nói site làm gì. Điểm khác biệt lớn nhất là file không rời máy, nhưng chỉ hiện bằng 3 huy hiệu chữ nhỏ. Không có lối tắt tới các công cụ được tìm nhiều. |
| Hiệu năng | Tốt: trang tĩnh, không ảnh trang trí, CSS 73 KB, font chỉ tải phần chữ cần dùng. Trang chủ 150 KB HTML vì đủ 108 thẻ công cụ, chấp nhận được vì dùng cho tìm kiếm tại chỗ. Lớp phủ chấm bi kèm mask và hai gradient tròn trên mọi trang tốn công vẽ nhưng nhẹ. |

### Từng khu vực

| Khu vực | Đang tốt | Chưa tốt và ảnh hưởng | Đề xuất | Ưu tiên |
|---|---|---|---|---|
| Header | Có thanh tìm kiếm Ctrl K, đổi ngôn ngữ, sáng/tối, tài khoản. Header dính đầu trang. | Danh mục nằm trong một menu nhỏ 224px, chỉ có tên danh mục: người dùng không thấy công cụ nào trước khi bấm. Header điện thoại có thể tràn (xem trên). | Desktop: menu "Công cụ" dạng mega menu, mỗi danh mục kèm 5 công cụ đầu. Điện thoại: logo, nút tìm, nút tài khoản, nút menu. Ngôn ngữ và chế độ sáng/tối chuyển vào menu. | **Critical** |
| Hero trang chủ | Ô tìm kiếm lớn, vùng thả file thông minh, chip danh mục có số lượng đếm tự động. | H1 là slogan, không mô tả sản phẩm. Thứ tự H1, lead, huy hiệu, tìm kiếm, thả file, chip làm hero dài, lại có hai hành động chính ngang nhau. Gradient và chấm bi giống template. | H1 nói rõ "Xử lý PDF, ảnh và văn bản ngay trên trình duyệt". Slogan thành dòng nhỏ phía trên. Tìm kiếm là hành động chính, kèm hàng "Phổ biến:" gồm 6 liên kết thật. Vùng thả file gọn thành một dòng. Chip danh mục chuyển xuống làm thanh điều hướng. | **Critical** |
| Danh sách công cụ | Nhóm theo danh mục, mỗi nhóm 8 công cụ kèm "Xem thêm", thứ tự PDF theo kiểu iLovePDF. | Thẻ cùng màu nền với trang. Thẻ trên điện thoại cao vì mô tả 2 dòng, 6 danh mục nên cuộn rất dài. Chip danh mục xuống nhiều dòng. | Thẻ trắng trên nền xám rất nhạt, viền mảnh, bóng nhẹ khi rê chuột. Mô tả 1 dòng trên điện thoại. Thanh chip danh mục cuộn ngang. | High |
| Niềm tin / giá trị | Có huy hiệu "Xử lý ngay trên máy bạn". | Điểm khác biệt quan trọng nhất không được giải thích. | Thêm một khối "Vì sao chọn FastKit" gồm 3 ý có thật (riêng tư, nhanh vì không tải lên, miễn phí không cần đăng ký) và liên kết tới chính sách quyền riêng tư. Không có số liệu bịa. | High |
| Trang công cụ | Breadcrumb, nút yêu thích, huy hiệu riêng tư, phần hướng dẫn và FAQ đầy đủ (tốt cho SEO). | Khối tiêu đề gradient cao khoảng 200–260px đẩy vùng thả file xuống. Trên điện thoại, vùng thao tác gần như nằm dưới màn hình đầu. Bên phải bài hướng dẫn trống khoảng 1/3 chiều rộng. | Tiêu đề gọn (icon, H1, mô tả, huy hiệu), không panel gradient. Vùng công cụ hiện ngay. Desktop: bài hướng dẫn bên trái, cột phải dính gồm công cụ liên quan và thẻ cam kết riêng tư. | **Critical** |
| Vùng thả file | Rõ ràng, có giới hạn và loại file, hỗ trợ dán. | Viền nét đứt nâu đậm (`#9A7B68`) trông nặng. | Viền nét đứt nhạt, nền trắng, icon trong ô màu nhẹ. Khi kéo file vào, viền chuyển cam và nền cam nhạt. | Medium |
| Nút / ô nhập | Đủ 44px, có focus rõ. | Nút phụ viền nâu đậm, ô nhập viền nâu, phẳng. | Nút chính cam, có bóng nhỏ. Nút phụ nền trắng, viền xám, có bóng nhỏ. Ô nhập viền xám (≥ 3:1) và vòng sáng khi được chọn. | Medium |
| Footer | Đủ danh mục, liên hệ, pháp lý. | Thiếu nhấn mạnh thương hiệu và cam kết. Bản quyền tách rời. | Cột thương hiệu kèm cam kết "file không rời máy". Thanh cuối gồm bản quyền và liên kết đổi ngôn ngữ. | Low |
| Nút Zalo | Không nhúng mã Zalo, chỉ là liên kết. | Viên thuốc xanh có chữ, cố định góc dưới, có thể che nút của công cụ trên điện thoại. | Điện thoại: nút tròn 48px chỉ có icon. Desktop giữ như cũ. | High |
| Danh mục, Gần đây, Yêu thích, tài khoản, trang tĩnh, 404 | Cấu trúc đúng, noindex đúng. | Tiêu đề mỗi trang một cỡ (3xl, 4xl, 5xl). | Dùng chung một khuôn tiêu đề trang. | Medium |
| Trang chủ: chọn file | Nhận dạng file bằng magic bytes. | Nút "Chọn file" chỉ nhận PDF và ảnh, dù đã có công cụ Word, Excel, PowerPoint sang PDF. | Thêm docx, doc, xlsx, xls, pptx, ppt vào danh sách nhận. | High |

---

## 2. Vấn đề cần khắc phục (tóm tắt)

1. H1 trang chủ không nói site làm gì. Hero dài, có hai hành động chính.
2. Header điện thoại quá chật. Menu danh mục không cho thấy công cụ.
3. Trang công cụ: vùng thao tác bị đẩy xuống. Bố cục desktop lãng phí cột phải.
4. Bảng màu đục, tông nâu và đào phủ toàn site. Màu danh mục quá rực.
5. Font tròn chưa tạo cảm giác sản phẩm chuyên nghiệp.
6. Nút Zalo che nội dung trên điện thoại.
7. Trang chủ không nhận file Office.

---

## 3. Concept thiết kế: "Calm utility"

Một bộ công cụ yên tĩnh, sạch, chính xác: nền trung tính gần trắng, thẻ trắng viền mảnh. Màu cam thương
hiệu chỉ xuất hiện ở hành động chính, liên kết, điểm nhấn và trạng thái chọn. Màu danh mục được làm dịu
(nền rất nhạt, chữ đậm) để vẫn phân biệt được mà không thành cầu vồng. Không ảnh minh hoạ, không
gradient lớn. Điểm nhấn thị giác chỉ có hai chỗ: tiêu đề hero có phần chữ cam, và ô tìm kiếm lớn có bóng mềm.

Tinh thần tham khảo: sự tiết chế màu của Linear và Vercel, thẻ sạch của Stripe, lối tắt bàn phím của
Raycast. Không sao chép bố cục của site nào.

Lý do chọn hướng này thay cho một hero nhiều màu:
- Người dùng FastKit đến để làm một việc cụ thể. Giao diện càng yên thì công cụ càng nổi.
- Nền trung tính làm nổi màu cam, giúp nút hành động dễ thấy hơn.
- Bản thân việc "riêng tư" cũng hợp với cảm giác điềm tĩnh và đáng tin.

---

## 4. Design System

Tất cả là biến CSS trong `src/styles/global.css`. Đổi ở đó là đổi toàn site, gồm cả chế độ tối.

### Màu (sáng / tối)

| Token | Sáng | Tối | Dùng cho |
|---|---|---|---|
| `--fk-bg` | `#FAFAF9` | `#0F0D0C` | Nền trang |
| `--fk-surface` | `#FFFFFF` | `#1A1715` | Thẻ, ô nhập, menu |
| `--fk-surface-2` | `#F4F3F1` | `#262220` | Nền rê chuột, khối phụ |
| `--fk-ink` | `#1C1917` | `#FAFAF9` | Chữ chính (17:1) |
| `--fk-muted` | `#57534E` | `#A8A29E` | Chữ phụ (≥ 7:1) |
| `--fk-line` | `#E7E5E4` | `#2E2A27` | Viền thẻ, đường kẻ |
| `--fk-field` | `#8F8A84` | `#7A736C` | Viền ô nhập (≥ 3:1, WCAG 1.4.11) |
| `--fk-primary` (cam chính) | `#C2410C` | `#FB923C` | Nút chính, liên kết (chữ trắng 5,2:1) |
| `--fk-primary-hover` | `#A8360A` | `#FDBA74` | Rê chuột |
| `--fk-primary-soft` | `#FFF4ED` | `#2A170C` | Nền nhấn nhẹ |
| `--fk-accent` (cam logo, phụ) | `#EA580C` | `#F97316` | Trang trí, ngôi sao, chấm nhấn |
| success / warning / error | `#15803D` / `#A16207` / `#B91C1C` | `#4ADE80` / `#FBBF24` / `#F87171` | Trạng thái |

Màu danh mục: nền mức 50, chữ mức 700, viền mức 100 (cùng độ sáng, khác sắc).

### Typography

- **UI:** Inter (đổi từ Be Vietnam Pro ngày 11/12/2026). Bản variable, giấy phép OFL, đủ dấu tiếng Việt, tự host qua @fontsource-variable, chỉ tải subset cần dùng.
- **Nunito vẫn được khai báo** (không tải nếu không dùng), vì công cụ VietQR, watermark, sửa PDF dùng nó để vẽ chữ lên canvas hoặc PDF. Ảnh chia sẻ (OG) cũng giữ Nunito.
- **Thang cỡ chữ** (px): 12 · 14 · 16 (thân) · 18 · 20 · 24 · 30 · 36 · 48 · hero `clamp(34px, 5.2vw, 56px)`.
- **Tiêu đề:** đậm 700, `letter-spacing: -0.02em` (hero -0.03em), `line-height` 1.15–1.25.
- **Thân bài:** 16px / 1.65. Chữ phụ 14px. Nhãn ô nhập 14px đậm 600.

### Khoảng cách, bo góc, bóng

- **Khoảng cách:** lưới 4px của Tailwind. Thẻ có đệm 16–20px. Giữa các section 64px (desktop) và 48px (điện thoại).
- **Khung trang:** tối đa 1152px, lề 16 / 24px.
- **Bo góc:** chip 8px · nút và ô nhập 10px · thẻ 14px · panel lớn 20px · viên thuốc 9999px.
- **Bóng:**
  - `xs` `0 1px 2px rgb(28 25 23 / .05)` cho nút phụ và thẻ;
  - `md` `0 8px 24px -10px rgb(28 25 23 / .16)` khi rê chuột lên thẻ;
  - `lg` `0 24px 48px -16px rgb(28 25 23 / .22)` cho menu và hộp thoại.
  - Chế độ tối dùng viền sáng hơn thay cho bóng.

### Thành phần

| Thành phần | Quy cách |
|---|---|
| Nút | Cao 44px (sm 36px, lg 52px), đậm 600, bo 10px. **Chính:** nền cam, chữ trắng, bóng xs, rê chuột thì đậm hơn. **Phụ:** nền trắng, viền xám, bóng xs. **Ghost:** trong suốt, rê chuột ra nền `surface-2`. **Icon:** 44×44. |
| Thẻ công cụ | Nền trắng, viền `line`, bo 14px. Ô icon 40px theo màu danh mục, tên đậm 600, mô tả 2 dòng (điện thoại 1 dòng). Rê chuột: nhấc 2px, viền cam nhạt, bóng md, hiện mũi tên. |
| Ô nhập | Cao 44px, nền trắng, viền `field`. Khi được chọn: viền cam và vòng sáng 3px cam 20%. |
| Icon | Bộ icon nét 2px, đầu tròn, lưới 24px như hiện có. Kích cỡ 16 / 18 / 20 / 22. |
| Chuyển động | 150–200ms ease-out, chỉ đổi transform, màu và bóng. Không hiệu ứng khi tải trang (tránh làm chậm hiển thị nội dung chính). Tôn trọng `prefers-reduced-motion`. |

---

## 5. Cấu trúc giao diện mới

- **Header:**
  - Desktop: logo · "Công cụ ▾" (mega menu 3 cột: danh mục, 5 công cụ đầu, "Xem tất cả n") · ô tìm kiếm · Yêu thích · Gần đây · ngôn ngữ · tài khoản · sáng/tối.
  - Điện thoại: logo · tìm kiếm · tài khoản · menu. Menu mở một panel chứa danh mục, Yêu thích, Gần đây, ngôn ngữ và sáng/tối.
- **Hero trang chủ:**
  - dòng nhỏ có biểu tượng khiên: "Nhanh chóng · Miễn phí · Riêng tư";
  - H1 mô tả sản phẩm, phần chữ cam;
  - lead có số công cụ đếm tự động;
  - ô tìm kiếm lớn;
  - hàng "Phổ biến:" gồm 6 liên kết;
  - vùng thả file một dòng;
  - 3 huy hiệu cam kết.
- **Thanh danh mục:** chip cuộn ngang, nhảy tới từng nhóm.
- **Yêu thích / Gần đây:** như cũ, chỉ hiện khi có dữ liệu.
- **Các nhóm công cụ:** tiêu đề nhóm, mô tả ngắn, lưới thẻ, "Xem thêm".
- **Vì sao chọn FastKit:** 3 thẻ (Riêng tư · Nhanh · Miễn phí), liên kết tới chính sách quyền riêng tư.
- **Footer:**
  - cột thương hiệu kèm cam kết;
  - danh mục;
  - FastKit;
  - liên hệ;
  - thanh cuối: bản quyền, ngôn ngữ.
- **Trang công cụ:**
  - breadcrumb;
  - tiêu đề gọn;
  - vùng công cụ ngay bên dưới;
  - bài hướng dẫn và FAQ, kèm cột phải dính (công cụ liên quan, cam kết riêng tư) trên màn hình ≥ 1024px.
- **Trang danh mục:** tiêu đề gọn, kèm lưới tất cả công cụ.
- **Điện thoại:**
  - một cột;
  - thẻ công cụ gọn;
  - chip cuộn ngang;
  - nút Zalo tròn chỉ có icon;
  - mọi vùng bấm ≥ 44px.

---

## 6. Danh sách thay đổi theo ưu tiên

| # | Thay đổi | Ưu tiên |
|---|---|---|
| 1 | Header mới, gồm mega menu desktop và menu điện thoại | Critical |
| 2 | Hero trang chủ: H1 mô tả, hàng "Phổ biến", vùng thả file gọn | Critical |
| 3 | Trang công cụ: tiêu đề gọn, vùng thao tác lên trên, cột phải | Critical |
| 4 | Bảng màu trung tính, font Be Vietnam Pro, token bo góc và bóng | High |
| 5 | Thẻ công cụ, nút, ô nhập, vùng thả file theo design system | High |
| 6 | Khối "Vì sao chọn FastKit" | High |
| 7 | Nút Zalo gọn trên điện thoại | High |
| 8 | Trang chủ nhận file Word, Excel, PowerPoint | High |
| 9 | Thanh chip danh mục cuộn ngang | Medium |
| 10 | Đồng bộ tiêu đề các trang phụ | Medium |
| 11 | Footer mới | Low |

Giữ nguyên:
- mọi URL, slug, nội dung SEO (title, description, FAQ, JSON-LD);
- API, tài khoản, đồng bộ, Gần đây, Yêu thích;
- CSP `script-src 'self'` (không thêm script inline);
- số công cụ đếm tự động.

> **Cập nhật 09/12/2026:** theo yêu cầu chủ dự án, H1 trang chủ giữ slogan thương hiệu
> "Nhanh chóng. Miễn phí. Riêng tư." (phần nhấn màu cam). Câu mô tả sản phẩm nằm ở dòng lead ngay dưới.
