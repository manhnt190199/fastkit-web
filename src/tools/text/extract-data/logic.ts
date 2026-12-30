/**
 * Trích xuất email, số điện thoại di động Việt Nam, URL, số, hashtag, @mention từ văn bản.
 * Chỉ dùng regex tuyến tính (không lồng lượng từ) → an toàn với văn bản lớn.
 */

export type Kind = 'emails' | 'phones' | 'urls' | 'numbers' | 'hashtags' | 'mentions';
export const KINDS: Kind[] = ['emails', 'phones', 'urls', 'numbers', 'hashtags', 'mentions'];

export interface ExtractOptions {
  dedupe: boolean;
  /** Chuẩn hoá số điện thoại về dạng 0xxxxxxxxx. */
  normalizePhones: boolean;
}

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
/** Di động VN: 03x, 05x, 07x, 08x, 09x (10 số) hoặc +84/84 thay cho số 0; cho phép dấu cách, chấm, gạch giữa các số. */
const PHONE = /(?<![\d+])(?:\(?\+84\)?|84|0)[ .-]?[35789](?:[ .-]?\d){8}(?![\d])/g;
const URL_RE = /\b(?:https?:\/\/|www\.)[^\s<>"'`{}|\\^]+/gi;
const NUMBER = /(?<![\p{L}\p{N}.,])[-−]?\d+(?:[.,]\d+)*/gu;
const HASHTAG = /(?<![\p{L}\p{M}\p{N}_&#])#[\p{L}\p{M}\p{N}_]+/gu;
const MENTION = /(?<![\p{L}\p{M}\p{N}_.@])@[\p{L}\p{M}\p{N}_.]+/gu;

/** Bỏ dấu câu dính ở cuối URL (dấu ) chỉ bỏ khi không cân bằng). */
export function trimUrl(u: string): string {
  let s = u.replace(/[.,;:!?'"…]+$/, '');
  while (s.endsWith(')') && (s.match(/\(/g)?.length ?? 0) < (s.match(/\)/g)?.length ?? 0)) {
    s = s.slice(0, -1).replace(/[.,;:!?'"…]+$/, '');
  }
  return s;
}

export function normalizePhone(p: string): string {
  const d = p.replace(/\D/g, '');
  return d.startsWith('84') ? '0' + d.slice(2) : d;
}

function uniq(list: string[], key: (s: string) => string): string[] {
  const seen = new Set<string>();
  return list.filter((s) => {
    const k = key(s);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export function extractAll(input: string, o: ExtractOptions): Record<Kind, string[]> {
  const text = input.normalize('NFC');
  const all = (re: RegExp) => Array.from(text.matchAll(re), (m) => m[0]);
  const r: Record<Kind, string[]> = {
    emails: all(EMAIL).map((e) => e.replace(/\.+$/, '')),
    phones: all(PHONE).map((p) => (o.normalizePhones ? normalizePhone(p) : p.trim())),
    urls: all(URL_RE).map(trimUrl).filter((u) => u.length > 4),
    numbers: all(NUMBER).map((n) => n.replace('−', '-')),
    hashtags: all(HASHTAG).filter((h) => /[\p{L}_]/u.test(h.slice(1))),
    mentions: all(MENTION)
      .map((m) => m.replace(/\.+$/, ''))
      .filter((m) => m.length > 1),
  };
  if (o.dedupe) {
    r.emails = uniq(r.emails, (s) => s.toLowerCase());
    r.phones = uniq(r.phones, normalizePhone);
    r.urls = uniq(r.urls, (s) => s);
    r.numbers = uniq(r.numbers, (s) => s);
    r.hashtags = uniq(r.hashtags, (s) => s.toLocaleLowerCase('vi'));
    r.mentions = uniq(r.mentions, (s) => s.toLowerCase());
  }
  return r;
}
