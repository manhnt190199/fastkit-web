/** Script trang "Gần đây" / "Yêu thích": mount Preact vào #library-root (không có script nội tuyến). */
import { h, render } from 'preact';
import LibraryApp from '@/library/LibraryApp';
import { LIBRARY_PATHS, type LibraryPageId } from '@/config/library-paths';
import type { Locale } from '@/tools/registry';

const root = document.getElementById('library-root');
if (root) {
  const view = root.dataset.view as LibraryPageId;
  const locale = (root.dataset.locale === 'en' ? 'en' : 'vi') as Locale;
  if (view in LIBRARY_PATHS) {
    root.replaceChildren();
    render(h(LibraryApp, { view, locale }), root);
    root.removeAttribute('aria-busy');
  }
}
