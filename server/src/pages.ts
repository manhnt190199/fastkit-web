/** Đường dẫn trang tài khoản trên site chính — dùng chung nguồn với frontend (src/config/account-paths.ts). */
import { ACCOUNT_PATHS, CONSENT_VERSION } from '../../src/config/account-paths.ts';

export type Locale = 'vi' | 'en';
export const PAGES = ACCOUNT_PATHS;
export const page = (name: keyof typeof PAGES, l: Locale) => PAGES[name][l];
export { CONSENT_VERSION };
