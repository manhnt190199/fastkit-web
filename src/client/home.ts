/**
 * Script trang chủ: ô tìm kiếm lớn (lọc thẻ công cụ ngay trên trang), vùng thả file
 * (nhận dạng loại file bằng magic bytes → gợi ý công cụ), Yêu thích / Dùng gần đây.
 * Thẻ công cụ được NHÂN BẢN từ thẻ đã render sẵn (cloneNode) → không sinh HTML từ chuỗi.
 */
import { searchTools } from '@/lib/search';
import { sniffFile, KIND_LABEL } from '@/lib/security/magic-bytes';
import { getFavorites, getRecent, clearRecent } from '@/lib/storage';
import { setHandoff } from '@/lib/handoff';
import { toolsForFileKind, type Locale } from '@/tools/registry';
import { LIMITS } from '@/config/limits';
import { fmt } from '@/i18n/fmt';
import { formatBytes } from '@/lib/format';
import { SYNC_EVENT } from '@/lib/account/sync';

const locale = (document.documentElement.lang === 'en' ? 'en' : 'vi') as Locale;
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T | null;
const status = $('home-status');
/** Thông báo ngắn cho trình đọc màn hình (vùng role=status duy nhất của trang chủ). */
const announce = (text: string) => {
  if (status) status.textContent = text;
};
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Lấy thẻ gốc của công cụ trong danh mục để nhân bản. */
function cardFor(id: string): HTMLElement | null {
  const src = document.querySelector<HTMLElement>(`#all-tools [data-tool-card="${CSS.escape(id)}"]`);
  if (!src) return null;
  const clone = src.cloneNode(true) as HTMLElement;
  // Thẻ nhân bản dùng thẻ <p> thay heading để không làm rối cấu trúc H2/H3 của trang
  const heading = clone.querySelector('h2,h3');
  if (heading) {
    const p = document.createElement('span');
    p.className = heading.className + ' block';
    p.textContent = heading.textContent;
    heading.replaceWith(p);
  }
  return clone;
}

function fillGrid(section: HTMLElement | null, ids: string[]) {
  if (!section) return;
  const grid = section.querySelector('[data-grid]');
  if (!grid) return;
  grid.replaceChildren();
  for (const id of ids) {
    const card = cardFor(id);
    if (card) grid.appendChild(card);
  }
  section.hidden = grid.childElementCount === 0;
}

// ───────────── Yêu thích / gần đây ─────────────
const fillLists = () => {
  fillGrid($('favorites'), getFavorites());
  fillGrid($('recent'), getRecent().slice(0, 4));
};
fillLists();
// Danh sách vừa được đồng bộ từ tài khoản → vẽ lại.
window.addEventListener(SYNC_EVENT, fillLists);
$('clear-recent')?.addEventListener('click', () => {
  clearRecent();
  fillGrid($('recent'), []);
});

// ───────────── Tìm kiếm tại chỗ ─────────────
const search = $<HTMLInputElement>('home-search');
const resultsSection = $('search-section');
const allTools = $('all-tools');
const noResults = $('search-empty');

function runSearch() {
  if (!search || !resultsSection || !allTools) return;
  const q = search.value;
  if (!q.trim()) {
    resultsSection.hidden = true;
    allTools.hidden = false;
    announce('');
    return;
  }
  // Trang chủ hiện TẤT CẢ kết quả (danh mục đầy đủ đã bị ẩn) — không cắt ở 30 như hộp tìm nhanh.
  const found = searchTools(q, locale, Infinity);
  announce(found.length ? fmt(status?.dataset.template ?? '', { count: found.length }) : fmt(noResults?.dataset.template ?? '', { q }));
  fillGrid(resultsSection, found.map((t) => t.id));
  resultsSection.hidden = false;
  allTools.hidden = true;
  if (noResults) {
    noResults.hidden = found.length > 0;
    noResults.textContent = found.length ? '' : fmt(noResults.dataset.template ?? '', { q });
    if (!found.length) resultsSection.hidden = false;
  }
}
search?.addEventListener('input', runSearch);
search?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    // Enter chỉ hiện kết quả liên quan để người dùng tự chọn — KHÔNG tự mở công cụ đầu tiên.
    e.preventDefault();
    runSearch();
    if (search.value.trim() && resultsSection && !resultsSection.hidden) {
      // Điện thoại: ẩn bàn phím để thấy danh sách kết quả.
      if (matchMedia('(pointer: coarse)').matches) search.blur();
      resultsSection.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  } else if (e.key === 'Escape') {
    search.value = '';
    runSearch();
  }
});
// Giữ kết quả khi người dùng bấm "Back"
if (search?.value) runSearch();

// Thanh chip danh mục trỏ tới #cat-… nằm trong #all-tools — đang tìm kiếm thì khối đó bị ẩn → xoá tìm kiếm trước
// (chạy trước hành động mặc định của link nên trình duyệt cuộn tới nhóm đã hiện lại).
document.querySelectorAll<HTMLAnchorElement>('a[href^="#cat-"]').forEach((a) =>
  a.addEventListener('click', () => {
    if (search && allTools?.hidden) {
      search.value = '';
      runSearch();
    }
  }),
);

// ───────────── Vùng thả file → gợi ý công cụ ─────────────
const drop = $('home-drop');
const fileInput = $<HTMLInputElement>('home-file');
const suggest = $('drop-suggest');

/** Lần thả/chọn file mới nhất — lần cũ còn đang đọc file (await) thì bỏ kết quả của nó (tránh trộn thẻ). */
let dropRun = 0;
async function onFiles(files: File[]) {
  if (!suggest || !files.length) return;
  const run = ++dropRun;
  const file = files[0]!;
  const title = suggest.querySelector('[data-title]');
  const grid = suggest.querySelector('[data-grid]');
  const empty = suggest.querySelector<HTMLElement>('[data-empty]');
  if (!title || !grid || !empty) return;
  grid.replaceChildren();
  suggest.hidden = false;
  const defaultEmpty = (empty.dataset.default ??= empty.textContent ?? '');
  empty.textContent = defaultEmpty;
  if (file.size > LIMITS.maxFileBytes) {
    title.textContent = file.name;
    // Báo đúng lý do (quá dung lượng), không phải "chưa hỗ trợ loại file này".
    empty.textContent = fmt(suggest.dataset.tooLarge ?? '', { max: formatBytes(LIMITS.maxFileBytes, locale) });
    empty.hidden = false;
    announce(`${title.textContent}. ${empty.textContent}`);
    return;
  }
  const kind = await sniffFile(file).catch(() => null);
  // Chỉ chuyển các file cùng loại với file đầu
  const sameKind: File[] = [];
  for (const f of files.slice(0, LIMITS.maxFiles)) if ((await sniffFile(f).catch(() => null)) === kind) sameKind.push(f);
  if (run !== dropRun) return; // đã có lần thả mới hơn
  title.textContent = fmt(suggest.dataset.template ?? '', { name: file.name });
  const tools = kind ? toolsForFileKind(kind, locale) : [];
  empty.hidden = tools.length > 0;
  if (kind) title.textContent += ` (${KIND_LABEL[kind]})`;
  grid.replaceChildren();
  announce(tools.length ? title.textContent : `${title.textContent}. ${empty.textContent}`);
  for (const tool of tools) {
    const card = cardFor(tool.id);
    if (!card) continue;
    // Bấm thẻ: lưu file tạm trong IndexedDB của trình duyệt rồi mở công cụ (không tải lên mạng)
    card.addEventListener('click', async (e) => {
      e.preventDefault();
      const href = (card as HTMLAnchorElement).href;
      await setHandoff(tool.id, sameKind);
      location.href = href;
    });
    grid.appendChild(card);
  }
  suggest.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
}

if (drop && fileInput) {
  let depth = 0;
  drop.addEventListener('dragenter', (e) => {
    e.preventDefault();
    depth++;
    drop.dataset.over = '';
  });
  drop.addEventListener('dragover', (e) => e.preventDefault());
  drop.addEventListener('dragleave', () => {
    depth = Math.max(0, depth - 1);
    if (!depth) delete drop.dataset.over;
  });
  drop.addEventListener('drop', (e) => {
    e.preventDefault();
    depth = 0;
    delete drop.dataset.over;
    onFiles(Array.from(e.dataTransfer?.files ?? []));
  });
  drop.querySelector('button')?.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    const files = Array.from(fileInput.files ?? []);
    fileInput.value = '';
    onFiles(files);
  });
}
