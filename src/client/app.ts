/**
 * Script chạy trên MỌI trang (TypeScript thuần, không Preact → nhẹ):
 * sáng/tối, hộp tìm kiếm (Ctrl/⌘ K), menu danh mục, gợi ý đổi ngôn ngữ, service worker.
 * Mọi nội dung chèn vào DOM dùng textContent / createElement (không innerHTML).
 */
import { searchTools } from '@/lib/search';
import { readJson, writeJson } from '@/lib/storage';
import { toolPath, type Locale } from '@/tools/registry';
import { fmt } from '@/i18n/fmt';
import { ICONS } from '@/lib/icons';
import { installErrorTracking, trackPageview } from '@/lib/track';
import { getHint } from '@/lib/account/hint';
import { startSync } from '@/lib/account/sync';

const root = document.documentElement;
const locale = (root.lang === 'en' ? 'en' : 'vi') as Locale;
const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

// ───────────── Sáng / tối ─────────────
/** Màu thanh trình duyệt (meta theme-color) theo giao diện — khớp --fk-bg ở global.css. */
const THEME_COLOR = { light: '#FAFAF9', dark: '#0F0D0C' } as const;
function applyTheme(theme: 'light' | 'dark') {
  root.dataset.theme = theme;
  // Nút là nút bật/tắt "Giao diện tối": trạng thái đọc được bằng trình đọc màn hình.
  document.querySelectorAll('[data-theme-toggle]').forEach((b) => b.setAttribute('aria-pressed', String(theme === 'dark')));
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme]);
}
// theme-init.js đã đặt data-theme trước khi vẽ trang → đồng bộ aria-pressed + theme-color theo nó.
applyTheme(root.dataset.theme === 'dark' ? 'dark' : 'light');
document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((btn) =>
  btn.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    writeJson('theme', next);
  }),
);

// ───────────── Menu danh mục (<details>): đóng khi bấm ra ngoài / Esc / Tab ra khỏi menu ─────────────
const menus = document.querySelectorAll<HTMLDetailsElement>('details[data-menu]');
menus.forEach((m) => {
  // Bàn phím: Tab sang phần tử khác ngoài menu → đóng (panel lớn không che phần tử đang được focus).
  // relatedTarget null (bấm chuột vào vùng không focus được, Safari không focus link khi bấm) → để handler "click" lo.
  m.addEventListener('focusout', (e) => {
    const next = e.relatedTarget as Node | null;
    if (m.open && next && !m.contains(next)) m.open = false;
  });
  // Nút menu điện thoại: nhãn "Mở menu" ↔ "Đóng menu" theo trạng thái.
  const summary = m.querySelector<HTMLElement>('summary[data-label-open]');
  if (summary)
    m.addEventListener('toggle', () => {
      const label = m.open ? summary.dataset.labelClose : summary.dataset.labelOpen;
      if (label) summary.setAttribute('aria-label', label);
    });
});
document.addEventListener('click', (e) => {
  menus.forEach((m) => {
    if (m.open && !m.contains(e.target as Node)) m.open = false;
  });
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape')
    menus.forEach((m) => {
      if (m.open) {
        m.open = false;
        m.querySelector('summary')?.focus();
      }
    });
});

// ───────────── Hộp tìm kiếm ─────────────
const dialog = document.getElementById('search-dialog') as HTMLDialogElement | null;
const input = document.getElementById('search-input') as HTMLInputElement | null;
const results = document.getElementById('search-results');
const status = document.getElementById('search-status');

if (isMac) document.querySelectorAll('[data-kbd]').forEach((k) => (k.textContent = '⌘ K'));

function svgIcon(name: string, size = 20): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  for (const d of ICONS[name] ?? ICONS.file!) {
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', d);
    svg.appendChild(p);
  }
  return svg;
}

function renderResults(q: string) {
  if (!results) return;
  results.replaceChildren();
  if (status) status.textContent = '';
  if (!q.trim()) return;
  const found = searchTools(q, locale, 12);
  // Chỉ thông báo số kết quả (vùng role=status), không đọc lại cả danh sách mỗi lần gõ.
  if (status && found.length) status.textContent = fmt(status.dataset.template ?? '', { count: found.length });
  if (!found.length) {
    const li = document.createElement('li');
    li.className = 'text-muted px-3 py-6 text-center';
    li.textContent = fmt(dialog?.dataset.noResults ?? '', { q });
    results.appendChild(li);
    if (status) status.textContent = li.textContent;
    return;
  }
  for (const tool of found) {
    const href = toolPath(tool, locale);
    if (!href) continue;
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = href;
    a.className =
      'text-ink hover:bg-surface-2 hover:text-ink focus:bg-surface-2 flex min-h-12 items-center gap-3 rounded-xl px-3 py-2 no-underline';
    const tile = document.createElement('span');
    tile.className = `tone-${tool.category} flex h-9 w-9 shrink-0 items-center justify-center rounded-lg`;
    tile.appendChild(svgIcon(tool.icon, 18));
    const text = document.createElement('span');
    text.className = 'min-w-0';
    const name = document.createElement('span');
    name.className = 'block font-semibold';
    name.textContent = tool.name[locale];
    const short = document.createElement('span');
    short.className = 'text-muted block truncate text-sm';
    short.textContent = tool.short[locale];
    text.append(name, short);
    a.append(tile, text);
    li.appendChild(a);
    results.appendChild(li);
  }
}

function openSearch() {
  const homeInput = document.getElementById('home-search') as HTMLInputElement | null;
  if (homeInput) {
    // Trang chủ có sẵn ô tìm kiếm lớn → dùng luôn ô đó
    homeInput.focus();
    homeInput.select();
    return;
  }
  if (!dialog || !input) return;
  if (!dialog.open) dialog.showModal();
  input.focus();
  input.select();
}

document.querySelectorAll('[data-search-open]').forEach((b) => b.addEventListener('click', openSearch));
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    openSearch();
  } else if (e.key === '/' && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
    const target = e.target as HTMLElement | null;
    if (target?.isContentEditable) return;
    e.preventDefault();
    openSearch();
  }
});
input?.addEventListener('input', () => renderResults(input.value));
input?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    // Luôn chặn: nếu không, form method="dialog" tự gửi và ĐÓNG hộp thoại (mất từ khoá).
    // Enter chỉ hiện danh sách kết quả để người dùng tự chọn — KHÔNG tự mở kết quả đầu tiên.
    e.preventDefault();
    renderResults(input.value);
    // Điện thoại: ẩn bàn phím để thấy hết danh sách.
    if (matchMedia('(pointer: coarse)').matches) input.blur();
  } else if (e.key === 'ArrowDown') {
    e.preventDefault();
    results?.querySelector<HTMLAnchorElement>('a')?.focus();
  }
});
results?.addEventListener('keydown', (e) => {
  const links = Array.from(results.querySelectorAll<HTMLAnchorElement>('a'));
  const i = links.indexOf(document.activeElement as HTMLAnchorElement);
  if (e.key === 'ArrowDown' && i >= 0) {
    e.preventDefault();
    links[Math.min(links.length - 1, i + 1)]?.focus();
  } else if (e.key === 'ArrowUp' && i >= 0) {
    e.preventDefault();
    if (i === 0) input?.focus();
    else links[i - 1]?.focus();
  }
});
// Bấm ra ngoài hộp thoại → đóng
dialog?.addEventListener('click', (e) => {
  if (e.target === dialog) dialog.close();
});

// ───────────── Gợi ý đổi ngôn ngữ (không tự chuyển hướng) ─────────────
const suggest = document.getElementById('lang-suggest');
if (suggest && !readJson<boolean>('langSuggestDismissed', false)) {
  const langs = (navigator.languages?.length ? navigator.languages : [navigator.language]).map((l) =>
    (l || '').toLowerCase(),
  );
  const prefersVi = langs.some((l) => l.startsWith('vi'));
  const show = locale === 'vi' ? !prefersVi && langs.length > 0 : prefersVi;
  if (show) suggest.hidden = false;
  suggest.querySelector('[data-lang-dismiss]')?.addEventListener('click', () => {
    suggest.hidden = true;
    writeJson('langSuggestDismissed', true);
  });
  suggest.querySelector('a')?.addEventListener('click', () => writeJson('langSuggestDismissed', true));
}

// ───────────── Tài khoản (header) + đồng bộ yêu thích ─────────────
// Không gọi API khi chưa đăng nhập: trạng thái lấy từ "gợi ý" trong localStorage (lib/account/hint.ts).
const hint = getHint();
document.querySelectorAll<HTMLAnchorElement>('[data-account]').forEach((a) => {
  const label = a.querySelector<HTMLElement>('[data-account-label]');
  const avatar = a.querySelector<HTMLElement>('[data-account-avatar]');
  const icon = a.querySelector<HTMLElement>('[data-account-icon]');
  if (hint) {
    a.href = a.dataset.accountHref ?? a.href;
    a.setAttribute('aria-label', `${a.dataset.accountText ?? ''}: ${hint.label}`);
    if (label) label.textContent = hint.label;
    if (avatar && icon) {
      avatar.textContent = ([...hint.label.trim()][0] ?? '?').toUpperCase();
      avatar.hidden = false;
      icon.hidden = true;
    }
  } else if (!/\/(dang-nhap|dang-ky|login|sign-up)$/.test(location.pathname)) {
    // Quay lại đúng trang đang xem sau khi đăng nhập. Chỉ gắn ?return= lúc người dùng bấm,
    // không ghi sẵn vào href: Googlebot thấy link sạch, không sinh hàng trăm biến thể /dang-nhap?return=…
    const addReturn = () => {
      const u = new URL(a.href, location.origin);
      u.searchParams.set('return', location.pathname);
      a.href = u.pathname + u.search;
    };
    a.addEventListener('click', addReturn);
    a.addEventListener('auxclick', addReturn);
    a.addEventListener('contextmenu', addReturn);
  }
});
startSync();

// ───────────── Thống kê không cookie ─────────────
installErrorTracking();
trackPageview();

// ───────────── Service worker (PWA, offline) ─────────────
// Chỉ có trong secure context (https hoặc localhost). Trên http://IP trình duyệt bỏ qua.
if ('serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      /* không quan trọng */
    });
  });
}
