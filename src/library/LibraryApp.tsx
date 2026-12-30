/**
 * Trang "Gần đây" và "Yêu thích" — đọc dữ liệu ngay trên trình duyệt (localStorage + IndexedDB).
 * Không gọi máy chủ. Danh sách công cụ đồng bộ theo tài khoản (nếu đăng nhập) qua lib/account/sync;
 * lịch sử FILE thì KHÔNG bao giờ rời trình duyệt.
 */
import { useEffect, useMemo, useState } from 'preact/hooks';
import { t } from '@/i18n';
import { fmt } from '@/i18n/fmt';
import { Icon } from '@/ui/Icon';
import { formatBytes } from '@/lib/format';
import { clearRecent, getFavorites, getRecent, onListsChange, toggleFavorite } from '@/lib/storage';
import { SYNC_EVENT } from '@/lib/account/sync';
import {
  FILE_HISTORY_DAYS,
  clearFileHistory,
  isFileHistoryOn,
  listFileHistory,
  removeFileEntry,
  setFileHistoryOn,
  type FileEntry,
} from '@/lib/file-history';
import { TOOLS, categoriesFor, hasLocale, toolPath, toolsInCategory, type Locale, type Tool } from '@/tools/registry';
import type { LibraryPageId } from '@/config/library-paths';

type L = ReturnType<typeof t>['library'];

const toolById = new Map(TOOLS.map((x) => [x.id, x]));
const toolsFor = (ids: string[], locale: Locale) =>
  ids.map((id) => toolById.get(id)).filter((x): x is Tool => !!x && hasLocale(x, locale));

/** Danh sách công cụ đổi (người dùng bấm ☆ ở tab khác, đồng bộ tài khoản…) → vẽ lại. */
function useLists() {
  const [, bump] = useState(0);
  useEffect(() => {
    const re = () => bump((n) => n + 1);
    const off = onListsChange(re);
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key.startsWith('fk:')) re();
    };
    window.addEventListener(SYNC_EVENT, re);
    window.addEventListener('storage', onStorage);
    return () => {
      off();
      window.removeEventListener(SYNC_EVENT, re);
      window.removeEventListener('storage', onStorage);
    };
  }, []);
  return { favorites: getFavorites(), recent: getRecent() };
}

function ToolCard({ tool, locale, onRemove, removeLabel }: { tool: Tool; locale: Locale; onRemove?: () => void; removeLabel?: string }) {
  return (
    <li class="relative">
      <a href={toolPath(tool, locale)} class={`tool-card h-full ${onRemove ? 'pr-11' : ''}`}>
        <span class={`tone-${tool.category} tool-card-icon`}>
          <Icon name={tool.icon} size={20} />
        </span>
        <span class="min-w-0 flex-1">
          <span class="tool-card-title">{tool.name[locale]}</span>
          <span class="text-muted mt-1 line-clamp-1 block text-[0.8125rem] leading-snug sm:line-clamp-2 sm:text-sm">{tool.short[locale]}</span>
        </span>
      </a>
      {onRemove && (
        <button type="button" class="btn-icon text-muted absolute top-1 right-1" onClick={onRemove} aria-label={removeLabel} title={removeLabel}>
          <Icon name="x" size={18} />
        </button>
      )}
    </li>
  );
}

const grid = 'grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4';

function SectionTitle({ text, count }: { text: string; count?: number }) {
  return (
    <h2 class="mb-4 flex items-baseline gap-2 text-xl font-bold">
      {text}
      {count !== undefined && count > 0 && <span class="text-muted text-sm font-semibold">{count}</span>}
    </h2>
  );
}

// ───────────── Gần đây ─────────────

function ago(at: number, locale: Locale) {
  const rtf = new Intl.RelativeTimeFormat(locale === 'vi' ? 'vi-VN' : 'en', { numeric: 'auto', style: 'short' });
  const s = Math.round((at - Date.now()) / 1000);
  const abs = Math.abs(s);
  if (abs < 60) return rtf.format(0, 'second');
  if (abs < 3600) return rtf.format(Math.round(s / 60), 'minute');
  if (abs < 86_400) return rtf.format(Math.round(s / 3600), 'hour');
  return rtf.format(Math.round(s / 86_400), 'day');
}

function FileCard({ e, locale, l, onRemove }: { e: FileEntry; locale: Locale; l: L; onRemove: () => void }) {
  const tool = toolById.get(e.toolId);
  const href = tool ? toolPath(tool, locale) : undefined;
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!e.thumb) return;
    const u = URL.createObjectURL(e.thumb);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [e.thumb]);
  const label = fmt(l.removeFile, { name: e.name });
  const body = (
    <>
      <span class="bg-surface-2 relative flex aspect-[16/10] items-center justify-center overflow-hidden">
        {url ? (
          <img src={url} alt="" class="h-full w-full object-cover" loading="lazy" decoding="async" />
        ) : (
          <span class={`tone-${tool?.category ?? 'pdf'} flex h-14 w-14 items-center justify-center rounded-2xl`}>
            <Icon name={e.kind === 'pdf' ? 'file' : 'image'} size={28} />
          </span>
        )}
        <span class="bg-bg text-ink absolute bottom-2 left-2 rounded-md px-2 py-0.5 text-xs font-bold uppercase shadow-sm">{e.kind === 'jpeg' ? 'JPG' : e.kind}</span>
      </span>
      <span class="block space-y-1 p-3">
        <span class="block truncate font-bold" title={e.name}>
          {e.name}
        </span>
        <span class="text-muted block text-sm">
          {formatBytes(e.size, locale)} · {ago(e.at, locale)}
        </span>
        {tool && <span class="text-primary block truncate text-sm font-semibold">→ {tool.name[locale]}</span>}
      </span>
    </>
  );
  return (
    <li class="relative">
      {href ? (
        <a href={href} class="card text-ink hover:border-primary block overflow-hidden p-0 no-underline transition-colors hover:shadow-[var(--shadow-card)]" title={tool ? fmt(l.usedIn, { tool: tool.name[locale] }) : undefined}>
          {body}
        </a>
      ) : (
        <div class="card block overflow-hidden p-0">{body}</div>
      )}
      <button type="button" class="btn-icon bg-bg absolute top-1.5 right-1.5 rounded-full shadow-sm" onClick={onRemove} aria-label={label} title={label}>
        <Icon name="x" size={18} />
      </button>
    </li>
  );
}

function RecentView({ locale }: { locale: Locale }) {
  const l = t(locale).library;
  const { recent } = useLists();
  const tools = toolsFor(recent, locale);
  const [files, setFiles] = useState<FileEntry[] | null>(null);
  const [on, setOn] = useState(isFileHistoryOn);
  const reload = () => listFileHistory().then(setFiles);
  useEffect(() => {
    void reload();
    // Quay lại tab (VD vừa mở file ở tab khác) → đọc lại.
    const onVis = () => document.visibilityState === 'visible' && void reload();
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);
  const bytes = useMemo(() => (files ?? []).reduce((n, e) => n + (e.thumb?.size ?? 0) + e.name.length * 2 + 64, 0), [files]);

  const clearAll = async () => {
    if (!confirm(l.clearConfirm)) return;
    await clearFileHistory();
    clearRecent();
    setFiles([]);
  };
  const toggle = async (v: boolean) => {
    setOn(v);
    await setFileHistoryOn(v);
    if (!v) setFiles([]);
  };

  return (
    <div class="space-y-10">
      <div class="border-line flex flex-col gap-4 border-b pb-6 sm:flex-row sm:items-start sm:justify-between">
        <div class="max-w-xl">
          <label class="check items-start">
            <input type="checkbox" class="mt-1" checked={on} onChange={(e) => void toggle(e.currentTarget.checked)} />
            <span>
              <span class="font-semibold">{l.remember}</span>
              <span class="hint block text-sm">{l.rememberHint}</span>
            </span>
          </label>
        </div>
        <button type="button" class="btn-secondary btn-sm shrink-0 self-start" onClick={() => void clearAll()} disabled={!files?.length && !tools.length}>
          <Icon name="trash" size={18} />
          {l.clear}
        </button>
      </div>

      <section aria-labelledby="lib-files">
        <div id="lib-files">
          <SectionTitle text={l.files} count={files?.length} />
        </div>
        {files === null ? (
          <p class="text-muted">{l.loading}</p>
        ) : files.length ? (
          <>
            <ul class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" role="list">
              {files.map((e) => (
                <FileCard
                  key={e.id}
                  e={e}
                  locale={locale}
                  l={l}
                  onRemove={() => {
                    void removeFileEntry(e.id);
                    setFiles(files.filter((x) => x.id !== e.id));
                  }}
                />
              ))}
            </ul>
            <p class="text-muted mt-3 text-xs">{l.reopenHint}</p>
            <p class="text-muted mt-1 font-mono text-xs">{fmt(l.stored, { size: formatBytes(bytes, locale), days: FILE_HISTORY_DAYS })}</p>
          </>
        ) : (
          <p class="text-muted">{on ? l.noFiles : l.filesOff}</p>
        )}
      </section>

      <section aria-labelledby="lib-tools">
        <div id="lib-tools">
          <SectionTitle text={l.tools} count={tools.length} />
        </div>
        {tools.length ? (
          <ul class={grid} role="list">
            {tools.map((x) => (
              <ToolCard key={x.id} tool={x} locale={locale} />
            ))}
          </ul>
        ) : (
          <p class="text-muted">{l.noTools}</p>
        )}
      </section>
    </div>
  );
}

// ───────────── Yêu thích ─────────────

/** Gợi ý khi chưa có yêu thích: 2 công cụ đầu của mỗi danh mục (thứ tự trong registry, không phải "phổ biến nhất"). */
function suggestions(locale: Locale): Tool[] {
  return categoriesFor(locale).flatMap((c) => toolsInCategory(c.id, locale).slice(0, 2)).slice(0, 8);
}

function FavoritesView({ locale }: { locale: Locale }) {
  const l = t(locale).library;
  const { favorites } = useLists();
  const tools = toolsFor(favorites, locale);
  if (!tools.length) {
    return (
      <div class="card space-y-4 p-6 sm:p-8">
        <span class="bg-primary-soft text-accent flex h-12 w-12 items-center justify-center rounded-xl">
          <Icon name="star" size={26} />
        </span>
        <h2 class="text-2xl font-bold">{l.favEmptyTitle}</h2>
        <p>{l.favEmptyText}</p>
        <ul class="grid gap-3 sm:grid-cols-2" role="list">
          {suggestions(locale).map((x) => (
            <ToolCard key={x.id} tool={x} locale={locale} />
          ))}
        </ul>
      </div>
    );
  }
  return (
    <section aria-label={l.favH1}>
      <ul class={grid} role="list">
        {tools.map((x) => (
          <ToolCard
            key={x.id}
            tool={x}
            locale={locale}
            removeLabel={fmt(l.favRemove, { name: x.name[locale] })}
            onRemove={() => toggleFavorite(x.id)}
          />
        ))}
      </ul>
    </section>
  );
}

export default function LibraryApp({ view, locale }: { view: LibraryPageId; locale: Locale }) {
  return view === 'recent' ? <RecentView locale={locale} /> : <FavoritesView locale={locale} />;
}
