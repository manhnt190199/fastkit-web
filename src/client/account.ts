/** Script các trang tài khoản: mount giao diện Preact vào #account-root (không có script nội tuyến). */
import { h, render } from 'preact';
import AccountApp from '@/account/AccountApp';
import { ACCOUNT_PATHS, type AccountPageId } from '@/config/account-paths';
import type { Locale } from '@/tools/registry';

const root = document.getElementById('account-root');
if (root) {
  const view = root.dataset.view as AccountPageId;
  const locale = (root.dataset.locale === 'en' ? 'en' : 'vi') as Locale;
  if (view in ACCOUNT_PATHS) {
    root.replaceChildren();
    render(h(AccountApp, { view, locale }), root);
    root.removeAttribute('aria-busy');
  }
}
