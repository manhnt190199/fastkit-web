/**
 * Script trang công cụ: nạp (dynamic import) đúng component của công cụ và mount bằng Preact.
 * Không dùng astro-island → không có script nội tuyến.
 */
import { h, render } from 'preact';
import { LOADERS } from '@/tools/loaders';
import { getFavorites, pushRecent, toggleFavorite } from '@/lib/storage';
import type { Locale } from '@/tools/registry';
import { trackError } from '@/lib/track';
import { SYNC_EVENT } from '@/lib/account/sync';

const root = document.getElementById('tool-root');

/**
 * Lỗi nạp chunk JS. Hai nguyên nhân thường gặp:
 * 1. Tab mở từ trước lần deploy, file /_astro/<hash>.js cũ không còn (404) → tải lại để lấy HTML mới.
 * 2. Lớp chống bot của Oneshield (iNET) chặn tạm thời (HTTP 429) khi trang tải nhiều file cùng lúc,
 *    hoặc mạng chập chờn → chờ vài giây, thử tải lại file; khi file tải được thì tải lại trang.
 * Trình duyệt nhớ lỗi nạp module trong cùng trang, nên phải tải lại trang (không import lại được).
 * Đếm số lần tự tải lại trong sessionStorage (theo đường dẫn, 3 phút) để không bao giờ lặp vô hạn.
 */
const RELOAD_KEY = 'fk:chunkReload';
const RELOAD_WINDOW_MS = 3 * 60_000;
const MAX_AUTO_RELOADS = 2;
const RETRY_DELAYS_S = [2, 5, 10, 20, 30];

function canAutoReload(): boolean {
  try {
    const raw = sessionStorage.getItem(RELOAD_KEY);
    const prev = raw ? (JSON.parse(raw) as { p?: string; at?: number; n?: number }) : null;
    const fresh = prev?.p === location.pathname && Date.now() - (prev.at ?? 0) < RELOAD_WINDOW_MS;
    const n = fresh ? (prev?.n ?? 1) : 0;
    if (n >= MAX_AUTO_RELOADS) return false;
    sessionStorage.setItem(RELOAD_KEY, JSON.stringify({ p: location.pathname, at: fresh ? prev!.at : Date.now(), n: n + 1 }));
    return true;
  } catch {
    return false; // không có sessionStorage → không tự tải lại (tránh lặp vô hạn)
  }
}

/** File dùng để kiểm tra máy chủ đã cho tải lại chưa: file nêu trong thông báo lỗi, hoặc script của trang. */
function probeUrl(message: string): string {
  const m = /https?:\/\/[^\s'"]+\.m?js\b/.exec(message);
  if (m && m[0].startsWith(location.origin)) return m[0];
  const s = document.querySelector<HTMLScriptElement>('script[type="module"][src*="/_astro/"]');
  return s?.src ?? location.href;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function recoverFromChunkError(message: string, say: (text: string) => void, locale: Locale): Promise<boolean> {
  const url = probeUrl(message);
  for (const delay of RETRY_DELAYS_S) {
    for (let left = delay; left > 0; left--) {
      say(locale === 'vi' ? `Máy chủ đang bận, đang tự thử lại sau ${left} giây…` : `The server is busy, retrying in ${left}s…`);
      await sleep(1000);
    }
    // Mạng lỗi → status 0 → thử lại lần sau.
    const status = await fetch(url, { cache: 'no-store', credentials: 'same-origin' }).then(
      (r) => r.status,
      () => 0,
    );
    // 200: file tải được; 404: trang đã cũ sau lần deploy → cả hai đều tải lại trang.
    if ((status === 200 || status === 404) && canAutoReload()) {
      say(locale === 'vi' ? 'Đang tải lại trang…' : 'Reloading…');
      location.reload();
      return true;
    }
    if (status === 200 || status === 404) return false; // đã tự tải lại đủ số lần
  }
  return false;
}

async function mount() {
  if (!root) return;
  const id = root.dataset.tool ?? '';
  const locale = (root.dataset.locale === 'en' ? 'en' : 'vi') as Locale;
  const variant = root.dataset.variant || undefined;
  const load = LOADERS[id];
  if (!load) return;
  try {
    const mod = await load();
    root.replaceChildren();
    render(h(mod.default, { toolId: id, locale, variant }), root);
    root.removeAttribute('aria-busy');
    pushRecent(id);
    try {
      sessionStorage.removeItem(RELOAD_KEY); // nạp thành công → cho phép tự tải lại ở lần lỗi sau
    } catch {
      /* bỏ qua */
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : '';
    trackError(e instanceof Error ? e.name : 'Error', msg, 'tool-load');
    const p = root.querySelector('[data-loading]');
    const say = (text: string) => {
      if (p) p.textContent = text;
    };
    if (await recoverFromChunkError(msg, say, locale)) return;
    if (p)
      p.textContent =
        locale === 'vi'
          ? 'Không tải được công cụ: mạng bị gián đoạn hoặc trang vừa được cập nhật. Hãy tải lại trang (F5).'
          : 'Could not load the tool: the connection dropped or the site was just updated. Please reload the page.';
  }
}

// Nút yêu thích cạnh tiêu đề
const fav = document.querySelector<HTMLButtonElement>('[data-fav]');
if (fav) {
  const id = fav.dataset.fav ?? '';
  const sync = () => {
    const on = getFavorites().includes(id);
    fav.setAttribute('aria-pressed', String(on));
    fav.setAttribute('aria-label', on ? (fav.dataset.labelOff ?? '') : (fav.dataset.labelOn ?? ''));
    fav.title = fav.getAttribute('aria-label') ?? '';
  };
  sync();
  fav.hidden = false;
  fav.addEventListener('click', () => {
    toggleFavorite(id);
    sync();
  });
  window.addEventListener(SYNC_EVENT, sync);
}

mount();
