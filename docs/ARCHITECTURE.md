# FastKit — Kiến trúc (đã duyệt ở Giai đoạn 1)

## Quyết định chính

| Hạng mục | Lựa chọn | Lý do ngắn |
|---|---|---|
| Framework | **Astro (static) + Preact** cho phần tương tác | Không sinh script inline → CSP `script-src 'self' 'wasm-unsafe-eval'` cố định, không cần nonce/hash; ít JS → Lighthouse ≥ 95 trên mobile; i18n có sẵn (vi ở gốc, en ở `/en/`) |
| Mount component | Tự mount Preact bằng module script ngoài (không dùng `astro-island`) và đặt `vite.build.assetsInlineLimit: 0` | Bảo đảm 0 script inline; CI kiểm tra |
| i18n | i18n routing của Astro + từ điển TypeScript `src/i18n/{vi,en}.ts` | Thiếu key là báo lỗi lúc compile |
| Biến môi trường | `PUBLIC_SITE_URL`, `SITE_ENV` (thiếu thì coi là `staging` → noindex) | Mặc định an toàn |
| URL | Không có `/` cuối, không có `.html` (`build.format: 'file'`) | Khớp với `try_files $uri $uri.html` |
| Trình quản lý gói | pnpm 10 (chặn postinstall, `minimumReleaseAge`) | Giảm rủi ro chuỗi cung ứng |
| PDF | `@cantoo/pdf-lib` (bản fork còn duy trì), `pdfjs-dist` 6.x | `pdf-lib` gốc không cập nhật từ 2021. pdf.js 6 đã bỏ hẳn đường eval (`isEvalSupported` không còn), CSP cũng chặn eval |
| Ảnh | Tự viết: nén (OffscreenCanvas), xoá EXIF (cắt segment, không mã hoá lại); HEIC: native → `heic-to` | Bớt thư viện |
| QR / ZIP | `uqr`, `fflate` | Nhỏ, không có dependency |
| Server | Nginx cài trực tiếp trên Ubuntu, **không Docker** | Docker vượt qua UFW; unattended-upgrades vá Nginx tự động. (Cập nhật: chủ dự án chọn code + build ngay trên server → server có Node 24 + pnpm, chỉ dùng lúc build) |
| Deploy | rsync → `/srv/fastkit/releases/<id>`, symlink `current`, giữ 5 bản | Rollback tức thì; user deploy chỉ đi qua `fastkit-deploy-gate` |
| Nén PDF | 2 chế độ: nén lại ảnh nhúng (giữ chữ); "PDF scan" chuyển trang thành ảnh (mất chữ, có cảnh báo) | Không dùng Ghostscript (AGPL) |

## Bộ nhận diện (cập nhật 05/12/2026)

Nguồn: `docs/brand/` (logo SVG các biến thể + `fastkit-brand.json`). Hình logo nằm ở **một chỗ duy nhất**:
`src/brand/marks.ts` (header, ảnh OG, icon PNG/PWA đều dùng file này); `node scripts/gen-brand.mjs` xuất lại
`public/favicon.svg` và `docs/brand/*`. Màu giao diện: biến `--fk-*` trong `src/styles/global.css`.

**Slogan:** „Nhanh chóng. Miễn phí. Riêng tư.” / „Fast. Free. Private.” — nằm ở `home.slogan` trong `src/i18n/{vi,en}.ts`
(`[ngoặc vuông]` = chữ nhấn màu primary, weight 800; phần còn lại 700). Dùng cho H1 trang chủ và ảnh chia sẻ
trang chủ (`renderHomeOg` trong `src/lib/og.ts`, bố cục theo mẫu ảnh chia sẻ nền trắng của bộ nhận diện).
Các bản lockup/ảnh chia sẻ SVG kèm slogan cũ („Nhanh tại chỗ, kín tại máy.”) đã gỡ khỏi `docs/brand/` ngày 05/12/2026
(còn trong lịch sử git, commit 34fb43e); ảnh chia sẻ hiện hành sinh lúc build: `dist/og/{vi,en}/home.png`.

| Vai trò | Sáng | Tối |
|---|---|---|
| Nền / bề mặt / bề mặt 2 | `#FFFFFF` / `#FFFAF5` / `#FFF1E6` | `#17100B` / `#211812` / `#2D2118` |
| Chữ / chữ phụ / viền | `#231710` / `#6A5143` / `#F2D8C4` | `#FFF4EB` / `#D1B8A6` / `#4D3828` |
| Chính (cam đất) | `#C2410C` (hover `#9A3412`, chữ trên nút `#FFFFFF`) | `#FB923C` (hover `#FDBA74`, chữ trên nút `#17100B`) |
| Nhấn (cam, chỉ trang trí/biểu tượng) | `#EA580C` | `#F97316` |
| Lỗi / thành công / cảnh báo | `#B91C1C` / `#15803D` / `#A16207` | `#F87171` / `#4ADE80` / `#FBBF24` |
| Viền ô nhập liệu (≥ 3:1) | `#9A7B68` | `#8F7462` |

Đã kiểm tra: mọi cặp chữ/nền ≥ 4.5:1 (WCAG AA), viền ô nhập ≥ 3:1.
Font: **Nunito** (OFL, tự host qua `@fontsource/nunito`), độ đậm 400/600/700/800.
Logo: biểu tượng ô vuông bo góc cam `#EA580C` với chữ FK trắng + chữ "FastKit" (đã chuyển thành path).

## Danh sách trang

30 công cụ (ảnh thẻ là 1 công cụ có 3 trang biến thể 3x4/4x6/2x3). Có 28 trang tiếng Anh vì Đọc số thành chữ và
TCVN3/VNI chỉ có bản tiếng Việt. Chi tiết slug: xem `src/tools/registry.ts` (Giai đoạn 3).
Slug được đổi tự do đến ngày go-live; sau đó mọi thay đổi phải qua `src/config/redirects.ts` → `redirects.map`.

## Lưu ý giai đoạn HTTP/IP

Ở `http://IP` trình duyệt không coi là secure context, nên các tính năng sau không chạy:
Service Worker, `crypto.randomUUID`/`crypto.subtle`, `navigator.clipboard`, SharedArrayBuffer.
Code phải có phương án dự phòng. Thử PWA qua `ssh -L 8080:localhost:80`.

## Cập nhật sau Giai đoạn 3–7 (2026-12-04)

- **Phiên bản thực tế**: Astro 7.4, Preact 11, Tailwind 4.3, TypeScript 6 (astro check chưa hỗ trợ TS 7), Vite 8,
  pdf.js 6.5, Node 24 LTS (NodeSource), pnpm 10.
- **Mã nguồn**: GitHub private repo + GitHub Actions CI (chỉ kiểm tra, không deploy) + Dependabot.
  Deploy vẫn chạy trên server: `deploy/deploy.sh` → `deploy@127.0.0.1` qua cổng `fastkit-deploy-gate`.
- **Ảnh OG + icon PWA**: sinh lúc build bằng satori + resvg (endpoint `src/pages/og/[locale]/[name].png.ts`).
- **Service worker**: `src/sw/sw.template.js` → `dist/sw.js` (postbuild): `/_astro/*` cache-first, HTML network-first,
  chỉ đăng ký trong secure context (HTTPS/localhost).
- **Redirect slug**: `src/config/redirects.ts` → `pnpm run gen:redirects` → `deploy/nginx/fastkit/redirects.map`.
- **Production Nginx**: `deploy/nginx/sites/production.conf.template` (domain thay từ `FK_DOMAIN` trong
  `/etc/fastkit/fastkit.conf`), `headers-production.conf` (HSTS, upgrade-insecure-requests), `tls.conf`.
  Áp dụng bằng `sudo bash deploy/server/update-nginx.sh`. Quy trình: `docs/GO-LIVE.md`.

## Tài khoản, thống kê, quản trị (2026-12-05)

Thêm dịch vụ `fastkit-api` (Node + SQLite, systemd, chỉ nghe localhost) sau nginx: đăng ký/đăng nhập (email + mật khẩu,
Google khi có HTTPS), đồng bộ yêu thích/gần đây, thống kê không cookie, trang quản trị `/quan-tri` (HTML server, không JS).
File người dùng vẫn KHÔNG lên server (body API tối đa 32 KB). Chi tiết vận hành: `docs/ACCOUNTS.md`.

