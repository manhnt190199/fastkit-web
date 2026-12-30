/**
 * Báo giá / phiếu thu / hoá đơn bán lẻ: dữ liệu, tính tiền (làm tròn tới đồng), nhãn song ngữ,
 * kiểm tra dữ liệu nháp đọc từ localStorage và hàm ngắt dòng dùng cho PDF.
 */
import { parseNum, roundTo, type Loc } from '@/lib/calc-kit/number';
import { numberToVietnameseWords } from '@/lib/vn/number-to-words';

export type DocType = 'quote' | 'receipt' | 'retail';
export const DOC_TYPES: DocType[] = ['quote', 'receipt', 'retail'];

export interface Party {
  name: string;
  address: string;
  phone: string;
  email: string;
  taxId: string;
}

export interface Seller extends Party {
  bank: string;
}

export interface LineItem {
  id: string;
  name: string;
  unit: string;
  qty: string;
  price: string;
  discount: string;
}

export interface QuoteDoc {
  type: DocType;
  number: string;
  /** YYYY-MM-DD */
  date: string;
  /** Hiệu lực báo giá (số ngày), chỉ dùng cho báo giá. */
  validDays: string;
  seller: Seller;
  buyer: Party;
  items: LineItem[];
  /** Thuế suất GTGT (%), chuỗi rỗng = không ghi thuế. */
  vatRate: string;
  notes: string;
}

export const MAX_ITEMS = 200;
export const LIMITS = { short: 120, long: 500, notes: 2000 };

let idSeq = 0;
export const newId = () => `i${Date.now().toString(36)}${(idSeq++).toString(36)}`;

export const emptyItem = (): LineItem => ({ id: newId(), name: '', unit: '', qty: '1', price: '', discount: '' });
const emptyParty = (): Party => ({ name: '', address: '', phone: '', email: '', taxId: '' });

export function emptyDoc(today: string): QuoteDoc {
  return {
    type: 'quote',
    number: '',
    date: today,
    validDays: '15',
    seller: { ...emptyParty(), bank: '' },
    buyer: emptyParty(),
    items: [emptyItem()],
    vatRate: '8',
    notes: '',
  };
}

// ───────────── Tính tiền ─────────────

export interface Line {
  index: number;
  id: string;
  name: string;
  unit: string;
  qty: number;
  price: number;
  discountPct: number;
  /** SL × đơn giá (làm tròn tới đồng). */
  gross: number;
  /** Tiền chiết khấu (làm tròn tới đồng). */
  discount: number;
  /** Thành tiền = gross − discount. */
  amount: number;
}

export type ItemError = 'qty' | 'price' | 'discount';

export interface Totals {
  lines: Line[];
  /** Tổng SL × đơn giá trước chiết khấu. */
  grossTotal: number;
  discountTotal: number;
  /** Cộng tiền hàng (sau chiết khấu, trước thuế). */
  subtotal: number;
  vatRate: number | null;
  vat: number;
  total: number;
  errors: { id: string; field: ItemError }[];
  vatError: boolean;
}

/** Dòng trống hoàn toàn (không tên, không giá) bị bỏ qua. */
const isBlank = (it: LineItem) => !it.name.trim() && !it.price.trim();

export function computeTotals(doc: Pick<QuoteDoc, 'items' | 'vatRate'>, locale: Loc): Totals {
  const lines: Line[] = [];
  const errors: Totals['errors'] = [];
  for (const it of doc.items) {
    if (isBlank(it)) continue;
    const qty = it.qty.trim() ? parseNum(it.qty, locale) : 1;
    const price = it.price.trim() ? parseNum(it.price, locale) : 0;
    const disc = it.discount.trim() ? parseNum(it.discount, locale) : 0;
    let bad = false;
    if (qty == null || qty < 0) {
      errors.push({ id: it.id, field: 'qty' });
      bad = true;
    }
    if (price == null || price < 0) {
      errors.push({ id: it.id, field: 'price' });
      bad = true;
    }
    if (disc == null || disc < 0 || disc > 100) {
      errors.push({ id: it.id, field: 'discount' });
      bad = true;
    }
    if (bad) continue;
    const gross = roundTo(qty! * price!, 0);
    const discount = roundTo((gross * disc!) / 100, 0);
    lines.push({
      index: lines.length + 1,
      id: it.id,
      name: it.name.trim(),
      unit: it.unit.trim(),
      qty: qty!,
      price: price!,
      discountPct: disc!,
      gross,
      discount,
      amount: gross - discount,
    });
  }
  const grossTotal = lines.reduce((s, l) => s + l.gross, 0);
  const discountTotal = lines.reduce((s, l) => s + l.discount, 0);
  const subtotal = lines.reduce((s, l) => s + l.amount, 0);
  let vatRate: number | null = null;
  let vatError = false;
  if (doc.vatRate.trim()) {
    const r = parseNum(doc.vatRate, locale);
    if (r == null || r < 0 || r > 100) vatError = true;
    else vatRate = r;
  }
  const vat = vatRate == null ? 0 : roundTo((subtotal * vatRate) / 100, 0);
  return { lines, grossTotal, discountTotal, subtotal, vatRate, vat, total: subtotal + vat, errors, vatError };
}

/** Số tiền bằng chữ tiếng Việt: "Một triệu hai trăm nghìn đồng". */
export function amountInWords(total: number): string {
  const n = Math.round(Math.abs(total));
  return numberToVietnameseWords(BigInt(n), { suffix: 'đồng' });
}

// ───────────── Nhãn chứng từ (dùng cho xem trước và PDF) ─────────────

export interface DocLabels {
  title: string;
  seller: string;
  buyer: string;
  sign: [string, string];
  signHint: string;
  number: string;
  date: string;
  valid: string;
  name: string;
  address: string;
  phone: string;
  email: string;
  taxId: string;
  bank: string;
  cols: { no: string; name: string; unit: string; qty: string; price: string; disc: string; amount: string };
  grossTotal: string;
  discountTotal: string;
  subtotal: string;
  vat: string;
  noVat: string;
  total: string;
  words: string;
  notes: string;
  currency: string;
  disclaimer: string;
  page: string;
}

const COMMON = {
  vi: {
    number: 'Số',
    date: 'Ngày',
    valid: 'Báo giá có hiệu lực {n} ngày kể từ ngày lập.',
    name: 'Tên',
    address: 'Địa chỉ',
    phone: 'Điện thoại',
    email: 'Email',
    taxId: 'Mã số thuế',
    bank: 'Tài khoản',
    cols: { no: 'STT', name: 'Tên hàng hoá, dịch vụ', unit: 'ĐVT', qty: 'SL', price: 'Đơn giá', disc: 'CK %', amount: 'Thành tiền' },
    grossTotal: 'Tổng tiền hàng',
    discountTotal: 'Chiết khấu',
    subtotal: 'Cộng tiền hàng',
    vat: 'Thuế GTGT ({r}%)',
    noVat: 'Giá chưa bao gồm thuế GTGT.',
    total: 'Tổng cộng thanh toán',
    words: 'Số tiền bằng chữ',
    notes: 'Ghi chú',
    currency: 'Đơn vị tính tiền: đồng',
    signHint: '(Ký, ghi rõ họ tên)',
    disclaimer: 'Chứng từ này không phải hoá đơn điện tử theo Nghị định 123/2020/NĐ-CP.',
    page: 'Trang {i}/{n}',
  },
  en: {
    number: 'No.',
    date: 'Date',
    valid: 'This quotation is valid for {n} days from the date of issue.',
    name: 'Name',
    address: 'Address',
    phone: 'Phone',
    email: 'Email',
    taxId: 'Tax ID',
    bank: 'Bank account',
    cols: { no: '#', name: 'Description', unit: 'Unit', qty: 'Qty', price: 'Unit price', disc: 'Disc. %', amount: 'Amount' },
    grossTotal: 'Total before discount',
    discountTotal: 'Discount',
    subtotal: 'Subtotal',
    vat: 'VAT ({r}%)',
    noVat: 'Prices exclude VAT.',
    total: 'Total due',
    words: 'Amount in words',
    notes: 'Notes',
    currency: 'Currency: VND',
    signHint: '(Signature and full name)',
    disclaimer: 'This document is not a VAT e-invoice under Vietnam’s Decree 123/2020/ND-CP.',
    page: 'Page {i}/{n}',
  },
} as const;

const BY_TYPE = {
  vi: {
    quote: { title: 'BÁO GIÁ', seller: 'Bên báo giá', buyer: 'Kính gửi', sign: ['Khách hàng', 'Người lập báo giá'] },
    receipt: { title: 'PHIẾU THU', seller: 'Đơn vị thu', buyer: 'Người nộp tiền', sign: ['Người nộp tiền', 'Người thu tiền'] },
    retail: { title: 'HOÁ ĐƠN BÁN LẺ', seller: 'Người bán', buyer: 'Người mua', sign: ['Người mua hàng', 'Người bán hàng'] },
  },
  en: {
    quote: { title: 'QUOTATION', seller: 'From', buyer: 'To', sign: ['Customer', 'Prepared by'] },
    receipt: { title: 'RECEIPT', seller: 'Received by', buyer: 'Received from', sign: ['Payer', 'Receiver'] },
    retail: { title: 'SALES RECEIPT', seller: 'Seller', buyer: 'Buyer', sign: ['Buyer', 'Seller'] },
  },
} as const;

export function docLabels(type: DocType, locale: Loc): DocLabels {
  const c = COMMON[locale];
  const t = BY_TYPE[locale][type];
  return { ...c, cols: { ...c.cols }, title: t.title, seller: t.seller, buyer: t.buyer, sign: [t.sign[0], t.sign[1]] };
}

/** Ngày trên chứng từ: vi "Ngày 07 tháng 12 năm 2026", en "7 December 2026". */
export function formatDocDate(iso: string, locale: Loc): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return '';
  const [, y, mo, d] = m;
  if (locale === 'vi') return `Ngày ${d} tháng ${mo} năm ${y}`;
  const date = new Date(Date.UTC(Number(y), Number(mo) - 1, Number(d)));
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date);
}

// ───────────── Ngắt dòng ─────────────

/**
 * Ngắt văn bản thành các dòng có độ rộng ≤ maxWidth theo hàm đo `measure`.
 * Giữ xuống dòng của người dùng; từ quá dài bị cắt theo ký tự.
 */
export function wrapText(text: string, maxWidth: number, measure: (s: string) => number): string[] {
  const out: string[] = [];
  for (const para of text.replace(/\r\n?/g, '\n').split('\n')) {
    const words = para.split(/[ \t]+/).filter(Boolean);
    if (!words.length) {
      out.push('');
      continue;
    }
    let line = '';
    for (const w of words) {
      const candidate = line ? `${line} ${w}` : w;
      if (measure(candidate) <= maxWidth) {
        line = candidate;
        continue;
      }
      if (line) out.push(line);
      // Từ dài hơn cả dòng: cắt theo ký tự.
      if (measure(w) > maxWidth) {
        let chunk = '';
        for (const ch of w) {
          if (chunk && measure(chunk + ch) > maxWidth) {
            out.push(chunk);
            chunk = ch;
          } else chunk += ch;
        }
        line = chunk;
      } else line = w;
    }
    out.push(line);
  }
  return out;
}

// ───────────── Đọc dữ liệu nháp an toàn ─────────────

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
const obj = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

function party(v: unknown): Party {
  const o = obj(v);
  return {
    name: str(o.name, LIMITS.short),
    address: str(o.address, LIMITS.long),
    phone: str(o.phone, 60),
    email: str(o.email, LIMITS.short),
    taxId: str(o.taxId, 30),
  };
}

/** Kiểm tra dữ liệu đọc từ localStorage (có thể hỏng hoặc từ phiên bản cũ). */
export function sanitizeDoc(raw: unknown, fallback: QuoteDoc): QuoteDoc {
  const o = obj(raw);
  const itemsRaw = Array.isArray(o.items) ? o.items.slice(0, MAX_ITEMS) : [];
  const items = itemsRaw.map((x) => {
    const it = obj(x);
    return {
      id: newId(),
      name: str(it.name, LIMITS.long),
      unit: str(it.unit, 30),
      qty: str(it.qty, 32),
      price: str(it.price, 32),
      discount: str(it.discount, 32),
    };
  });
  const date = str(o.date, 10);
  return {
    type: DOC_TYPES.includes(o.type as DocType) ? (o.type as DocType) : fallback.type,
    number: str(o.number, 60),
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : fallback.date,
    validDays: str(o.validDays, 6),
    seller: { ...party(o.seller), bank: str(obj(o.seller).bank, LIMITS.long) },
    buyer: party(o.buyer),
    items: items.length ? items : [emptyItem()],
    vatRate: typeof o.vatRate === 'string' ? o.vatRate.slice(0, 8) : fallback.vatRate,
    notes: str(o.notes, LIMITS.notes),
  };
}

export interface Draft {
  name: string;
  savedAt: number;
  doc: QuoteDoc;
}
export const MAX_DRAFTS = 20;

export function sanitizeDrafts(raw: unknown, today: string): Draft[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, MAX_DRAFTS)
    .map((x) => {
      const o = obj(x);
      return {
        name: str(o.name, 80) || '—',
        savedAt: typeof o.savedAt === 'number' && Number.isFinite(o.savedAt) ? o.savedAt : 0,
        doc: sanitizeDoc(o.doc, emptyDoc(today)),
      };
    });
}

/** Lưu nháp: thay bản cùng tên, mới nhất lên đầu, tối đa MAX_DRAFTS. */
export function upsertDraft(list: Draft[], draft: Draft): Draft[] {
  return [draft, ...list.filter((d) => d.name !== draft.name)].slice(0, MAX_DRAFTS);
}
