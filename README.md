# FastKit

Bộ công cụ trực tuyến miễn phí (PDF, ảnh, văn bản, tiện ích Việt Nam, lập trình). **Mọi xử lý chạy trên trình duyệt** —
file người dùng không bao giờ được gửi lên server. Server chỉ phục vụ file tĩnh.

Trang web: **https://fastkit.vn**

- Kiến trúc và các quyết định kỹ thuật: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- Ghi chú pháp lý: [docs/LEGAL-NOTES.md](docs/LEGAL-NOTES.md)

> Đây là bản công khai mã nguồn để tham khảo. Script vận hành server và tài liệu nội bộ được giữ riêng,
> nên các lệnh `deploy/*.sh` nhắc trong README không có ở đây. Mã nguồn được công khai để xem và học hỏi;
> chưa kèm giấy phép mã nguồn mở, nên mọi quyền vẫn thuộc tác giả.

## Công nghệ

Astro 7 (static) + Preact 11 + TypeScript + Tailwind CSS 4, pnpm 10, Node 24. Thư viện xử lý: `@cantoo/pdf-lib`,
`pdfjs-dist`, `heic-to`, `uqr`, `fflate`. Không script/style nội tuyến → CSP cố định `script-src 'self' 'wasm-unsafe-eval'`.

## Chạy trên máy (local)

```bash
pnpm install
cp .env.example .env          # sửa PUBLIC_SITE_URL nếu cần; SITE_ENV=staging
pnpm dev                      # http://localhost:4321
```

## Lệnh

| Lệnh | Việc |
|---|---|
| `pnpm dev` | Chạy thử có hot reload |
| `pnpm run build` | Build vào `dist/` (chép tài nguyên pdf.js, sinh service worker, nén trước gzip/brotli) |
| `pnpm run verify` | Kiểm tra `dist/`: 0 script/style nội tuyến, 1 H1/trang, title ≤ 60, description ≤ 155, noindex đúng chế độ… |
| `pnpm run test` | Unit test (Vitest) |
| `pnpm run lint` / `pnpm run typecheck` | ESLint / astro check |
| `pnpm run check:hosts` | Báo lỗi nếu hardcode IP, domain của site hoặc domain lạ ngoài `.env` |
| `pnpm run gen:redirects` | Sinh `deploy/nginx/fastkit/redirects.map` từ `src/config/redirects.ts` |
| `pnpm run check` | Tất cả các bước trên + `pnpm audit` (deploy.sh chạy lệnh này trước khi deploy) |
| `deploy/deploy.sh` | Kiểm tra + build + deploy (release mới, giữ 5 bản, tự rollback nếu lỗi) |
| `deploy/rollback.sh` | Quay về bản trước |

## Biến môi trường

Xem [.env.example](.env.example). Quan trọng nhất:

- `PUBLIC_SITE_URL` — URL gốc; mọi URL tuyệt đối (canonical, hreflang, OG, sitemap, JSON-LD) sinh từ đây.
- `SITE_ENV` — `staging` (mặc định, noindex mọi trang, robots chặn, không sitemap, dải "Bản thử nghiệm")
  hoặc `production` (build dừng nếu URL không phải https hoặc là IP).

## Cấu trúc

```
src/
  tools/registry.ts        NGUỒN DUY NHẤT về công cụ (slug, tên, mô tả, từ khoá, ngày cập nhật)
  tools/loaders.ts         dynamic import component từng công cụ
  tools/<nhóm>/<id>/       Tool.tsx (+ logic.ts, worker.ts, test)
  content/tools/{vi,en}/   nội dung SEO từng trang công cụ (Markdown, schema kiểm tra độ dài)
  content/pages/{vi,en}/   Giới thiệu, Quyền riêng tư, Điều khoản
  config/                  site.ts (env), limits.ts, salary-vn.ts, banks-vn.ts, redirects.ts
  lib/security/            magic bytes, kích thước ảnh từ header, làm sạch tên file, kiểm tra file
  ui/                      component Preact dùng chung (Dropzone, ProgressBar, DownloadButton…)
  components/, layouts/    Astro (không chạy JS phía trình duyệt)
  client/                  script trình duyệt: app.ts (mọi trang), home.ts, tool.ts
scripts/                   copy-vendor, postbuild (SW + nén), verify-build, check-hardcoded-hosts, gen-redirects
deploy/                    Nginx, script server, deploy/rollback
```

## Thêm một công cụ mới

1. Thêm một mục vào `src/tools/registry.ts` (id, slug vi/en, tên, mô tả, từ khoá, `updated`).
2. Tạo `src/tools/<nhóm>/<id>/Tool.tsx` (default export, nhận `ToolProps`), khai báo trong `src/tools/loaders.ts`.
3. Viết `src/content/tools/vi/<id>.md` (và `en/<id>.md` nếu có bản tiếng Anh).
4. `pnpm run check` → `deploy/deploy.sh`.

Trang, sitemap, tìm kiếm, ảnh OG, liên kết "Công cụ liên quan" và số lượng công cụ ở trang chủ tự cập nhật.

## Quy tắc bảo mật khi viết code

- Không gửi dữ liệu người dùng ra mạng; không tải gì từ CDN lúc chạy.
- Không `eval`, `new Function`, `innerHTML`, `dangerouslySetInnerHTML` (ESLint chặn); không script/style nội tuyến
  (`pnpm run verify` chặn).
- File đầu vào luôn qua `Dropzone` (magic bytes, dung lượng, số file, megapixel). Tác vụ nặng chạy trong Worker có timeout.
- Ngẫu nhiên dùng `crypto.getRandomValues` (`src/lib/random.ts`), không dùng `Math.random`.
