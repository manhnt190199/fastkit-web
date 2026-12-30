import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t, fmt } from '@/i18n';
import { downloadBlob } from '@/lib/download';
import { SNIFF_BYTES, detectKind } from '@/lib/security/magic-bytes';
import { fmtNum, formatInput, parseNum, type Loc } from '@/lib/calc-kit/number';
import { Note, ResultRow, ResultTable, Seg } from '@/lib/calc-kit/ui';
import { useStored } from '@/lib/calc-kit/storage';
import {
  MAX_ITEMS,
  amountInWords,
  computeTotals,
  docLabels,
  emptyDoc,
  emptyItem,
  formatDocDate,
  sanitizeDoc,
  sanitizeDrafts,
  upsertDraft,
  type DocType,
  type Draft,
  type LineItem,
  type Party,
  type QuoteDoc,
  type Seller,
} from './logic';
import type { LogoImage } from './pdf';
import { DateField } from '@/ui/DateField';

const T = {
  vi: {
    legal:
      'Báo giá, phiếu thu, hoá đơn bán lẻ tạo ở đây là chứng từ nội bộ / gửi khách tham khảo, KHÔNG phải hoá đơn điện tử hợp pháp theo Nghị định 123/2020/NĐ-CP. Khi bán hàng cần xuất hoá đơn, hãy dùng phần mềm hoá đơn điện tử đã đăng ký với cơ quan thuế.',
    docType: 'Loại chứng từ',
    types: { quote: 'Báo giá', receipt: 'Phiếu thu', retail: 'Hoá đơn bán lẻ' },
    number: 'Số chứng từ',
    numberPh: 'VD: BG-2026-001',
    date: 'Ngày lập',
    validDays: 'Hiệu lực báo giá (ngày)',
    seller: 'Bên bán / đơn vị lập',
    buyer: 'Khách hàng',
    name: 'Tên',
    address: 'Địa chỉ',
    phone: 'Điện thoại',
    email: 'Email',
    taxId: 'Mã số thuế',
    bank: 'Tài khoản ngân hàng (không bắt buộc)',
    logo: 'Logo (PNG/JPEG, tối đa 1 MB)',
    logoHint: 'Logo chỉ nằm trong bộ nhớ trang này, không được lưu vào bản nháp.',
    logoRemove: 'Bỏ logo',
    errLogoType: 'Logo phải là ảnh PNG hoặc JPEG.',
    errLogoSize: 'Logo vượt quá 1 MB.',
    items: 'Hàng hoá, dịch vụ',
    itemName: 'Tên hàng hoá, dịch vụ',
    unit: 'ĐVT',
    qty: 'SL',
    price: 'Đơn giá (đ)',
    disc: 'CK %',
    amount: 'Thành tiền',
    row: 'Dòng {n}',
    remove: 'Xoá dòng {n}',
    add: 'Thêm dòng',
    maxItems: `Tối đa ${MAX_ITEMS} dòng.`,
    vat: 'Thuế GTGT',
    vatNone: 'Không ghi',
    vatCustom: 'Khác',
    vatCustomLabel: 'Thuế suất khác (%)',
    notes: 'Ghi chú, điều khoản',
    notesPh: 'VD: Giao hàng trong 3 ngày; thanh toán chuyển khoản…',
    errRow: 'Dòng {n}: {f} không hợp lệ.',
    fields: { qty: 'số lượng', price: 'đơn giá', discount: 'chiết khấu (0–100%)' },
    errVat: 'Thuế suất phải từ 0 đến 100%.',
    totals: 'Tổng tiền',
    pdf: 'Tải PDF (A4)',
    pdfBusy: 'Đang tạo PDF…',
    print: 'In',
    newDoc: 'Tạo chứng từ mới',
    confirmNew: 'Xoá nội dung đang soạn để bắt đầu chứng từ mới?',
    drafts: 'Bản nháp đã lưu',
    draftName: 'Tên bản nháp',
    saveDraft: 'Lưu nháp',
    load: 'Mở',
    del: 'Xoá',
    noDrafts: 'Chưa có bản nháp nào. Nội dung đang soạn vẫn được tự lưu trên trình duyệt này.',
    saved: 'Đã lưu “{n}”.',
    autosave:
      'Nội dung đang soạn được tự lưu trong trình duyệt của bạn (localStorage), không gửi lên máy chủ.',
    preview: 'Xem trước',
    previewHint: 'Bấm “In” để in phần xem trước này (chọn khổ A4). PDF tải về có bố cục chuẩn hơn.',
    empty: 'Thêm ít nhất một dòng hàng hoá để xuất chứng từ.',
    file: { quote: 'bao-gia', receipt: 'phieu-thu', retail: 'hoa-don-ban-le' },
  },
  en: {
    legal:
      'Quotations and receipts made here are internal or informational documents. They are NOT legal VAT e-invoices under Vietnam’s Decree 123/2020/ND-CP; use registered e-invoice software when an invoice is required.',
    docType: 'Document type',
    types: { quote: 'Quotation', receipt: 'Receipt', retail: 'Sales receipt' },
    number: 'Document number',
    numberPh: 'e.g. Q-2026-001',
    date: 'Date',
    validDays: 'Valid for (days)',
    seller: 'Seller / issuer',
    buyer: 'Customer',
    name: 'Name',
    address: 'Address',
    phone: 'Phone',
    email: 'Email',
    taxId: 'Tax ID',
    bank: 'Bank account (optional)',
    logo: 'Logo (PNG/JPEG, max 1 MB)',
    logoHint: 'The logo stays in this page’s memory only and is not saved in drafts.',
    logoRemove: 'Remove logo',
    errLogoType: 'The logo must be a PNG or JPEG image.',
    errLogoSize: 'The logo is larger than 1 MB.',
    items: 'Items',
    itemName: 'Description',
    unit: 'Unit',
    qty: 'Qty',
    price: 'Unit price (VND)',
    disc: 'Disc. %',
    amount: 'Amount',
    row: 'Row {n}',
    remove: 'Remove row {n}',
    add: 'Add row',
    maxItems: `Up to ${MAX_ITEMS} rows.`,
    vat: 'VAT',
    vatNone: 'None',
    vatCustom: 'Other',
    vatCustomLabel: 'Other VAT rate (%)',
    notes: 'Notes and terms',
    notesPh: 'e.g. Delivery within 3 days; bank transfer…',
    errRow: 'Row {n}: invalid {f}.',
    fields: { qty: 'quantity', price: 'unit price', discount: 'discount (0–100%)' },
    errVat: 'The VAT rate must be between 0 and 100%.',
    totals: 'Totals',
    pdf: 'Download PDF (A4)',
    pdfBusy: 'Creating PDF…',
    print: 'Print',
    newDoc: 'New document',
    confirmNew: 'Clear the current document and start a new one?',
    drafts: 'Saved drafts',
    draftName: 'Draft name',
    saveDraft: 'Save draft',
    load: 'Open',
    del: 'Delete',
    noDrafts: 'No drafts yet. The document you are editing is still autosaved in this browser.',
    saved: 'Saved “{n}”.',
    autosave: 'Your document is autosaved in your browser (localStorage) and never sent to a server.',
    preview: 'Preview',
    previewHint: 'Click “Print” to print this preview (choose A4). The downloaded PDF has a cleaner layout.',
    empty: 'Add at least one item to export the document.',
    file: { quote: 'quotation', receipt: 'receipt', retail: 'sales-receipt' },
  },
} as const;

const VAT_PRESETS = ['0', '5', '8', '10'];
const MAX_LOGO = 1_000_000;

const pad = (n: number) => String(n).padStart(2, '0');
const isoToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/** Đọc logo: kiểm tra magic bytes, vẽ lại qua canvas (tối đa 600 px) → PNG sạch để nhúng PDF. */
async function readLogo(file: File): Promise<(LogoImage & { url: string }) | 'type' | 'size'> {
  if (file.size > MAX_LOGO) return 'size';
  const kind = detectKind(new Uint8Array(await file.slice(0, SNIFF_BYTES).arrayBuffer()));
  if (kind !== 'png' && kind !== 'jpeg') return 'type';
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 600 / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * k));
  const h = Math.max(1, Math.round(bmp.height * k));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw Object.assign(new Error('canvas'), { code: 'unsupported' });
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
  if (!blob) throw Object.assign(new Error('toBlob'), { code: 'unsupported' });
  return {
    bytes: new Uint8Array(await blob.arrayBuffer()),
    width: w,
    height: h,
    url: URL.createObjectURL(blob),
  };
}

function TextField(p: {
  id: string;
  label: string;
  value: string;
  onInput: (v: string) => void;
  maxLength?: number;
  placeholder?: string;
  type?: 'text' | 'tel' | 'email' | 'date';
  class?: string;
}) {
  return (
    <div class={p.class}>
      <label class="label" for={p.id}>
        {p.label}
      </label>
      {p.type === 'date' ? (
        <DateField id={p.id} value={p.value} onValue={p.onInput} />
      ) : (
        <input
          id={p.id}
          class="field"
          type={(p.type ?? 'text') as 'text'}
          autoComplete="off"
          maxLength={p.maxLength ?? 120}
          placeholder={p.placeholder}
          value={p.value}
          onInput={(e) => p.onInput(e.currentTarget.value)}
        />
      )}
    </div>
  );
}

/** Ô số gọn trong bảng hàng hoá: định dạng lại khi rời ô, viền đỏ khi lỗi. */
function NumCell(p: {
  label: string;
  value: string;
  onInput: (v: string) => void;
  locale: Loc;
  invalid: boolean;
  maxFrac?: number;
}) {
  return (
    <input
      class={`field px-2 text-right font-mono ${p.invalid ? 'border-error' : ''}`}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      maxLength={32}
      aria-label={p.label}
      aria-invalid={p.invalid ? 'true' : undefined}
      value={p.value}
      onInput={(e) => p.onInput(e.currentTarget.value)}
      onBlur={() => {
        const n = parseNum(p.value, p.locale);
        if (n != null) p.onInput(formatInput(n, p.locale, p.maxFrac ?? 3));
      }}
    />
  );
}

export default function Tool({ locale }: ToolProps) {
  const s = T[locale];
  const ui = t(locale).ui;
  const today = useMemo(isoToday, []);
  const [doc, setDoc] = useStored<QuoteDoc>('quote-generator:doc', emptyDoc(today), sanitizeDoc);
  const [drafts, setDrafts] = useStored<Draft[]>('quote-generator:drafts', [], (raw) =>
    sanitizeDrafts(raw, today),
  );
  const [draftName, setDraftName] = useState('');
  const [savedMsg, setSavedMsg] = useState('');
  const [logo, setLogo] = useState<(LogoImage & { url: string }) | null>(null);
  const [logoErr, setLogoErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => logo && URL.revokeObjectURL(logo.url), [logo]);

  const totals = useMemo(() => computeTotals(doc, locale), [doc, locale]);
  const L = docLabels(doc.type, locale);
  const upd = (patch: Partial<QuoteDoc>) => setDoc((d) => ({ ...d, ...patch }));
  const updSeller = (k: keyof Seller) => (v: string) =>
    setDoc((d) => ({ ...d, seller: { ...d.seller, [k]: v } }));
  const updBuyer = (k: keyof Party) => (v: string) =>
    setDoc((d) => ({ ...d, buyer: { ...d.buyer, [k]: v } }));
  const updItem = (id: string, k: keyof LineItem) => (v: string) =>
    setDoc((d) => ({ ...d, items: d.items.map((it) => (it.id === id ? { ...it, [k]: v } : it)) }));
  const removeItem = (id: string) =>
    setDoc((d) => {
      const items = d.items.filter((it) => it.id !== id);
      return { ...d, items: items.length ? items : [emptyItem()] };
    });
  const addItem = () =>
    setDoc((d) => (d.items.length >= MAX_ITEMS ? d : { ...d, items: [...d.items, emptyItem()] }));

  const lineById = new Map(totals.lines.map((l) => [l.id, l]));
  const badField = (id: string, f: 'qty' | 'price' | 'discount') =>
    totals.errors.some((e) => e.id === id && e.field === f);
  const rowErrors = totals.errors.map((e) =>
    fmt(s.errRow, { n: doc.items.findIndex((it) => it.id === e.id) + 1, f: s.fields[e.field] }),
  );
  if (totals.vatError) rowErrors.push(s.errVat);

  const isPresetVat = doc.vatRate === '' || VAT_PRESETS.includes(doc.vatRate);
  const [customVat, setCustomVat] = useState(!isPresetVat);
  const vatSeg = customVat ? 'custom' : doc.vatRate === '' ? 'none' : doc.vatRate;

  const onLogo = async (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    setLogoErr(null);
    try {
      const r = await readLogo(file);
      if (r === 'type') setLogoErr(s.errLogoType);
      else if (r === 'size') setLogoErr(s.errLogoSize);
      else setLogo(r);
    } catch (err) {
      setLogoErr(describeError(err, ui, file.name));
    }
  };

  const fileName = `${s.file[doc.type]}-${(doc.number.trim() || doc.date).replace(/[^\w-]+/g, '_').slice(0, 40)}.pdf`;
  const exportPdf = async () => {
    setBusy(true);
    setError(null);
    try {
      const { buildQuotePdf } = await import('./pdf');
      const bytes = await buildQuotePdf(doc, totals, locale, logo);
      downloadBlob(new Blob([bytes as BlobPart], { type: 'application/pdf' }), fileName);
    } catch (e) {
      setError(describeError(e, ui));
    } finally {
      setBusy(false);
    }
  };

  const saveDraft = () => {
    const name = draftName.trim() || doc.number.trim() || `${s.types[doc.type]} ${doc.date}`;
    setDrafts((list) => upsertDraft(list, { name: name.slice(0, 80), savedAt: Date.now(), doc }));
    setSavedMsg(fmt(s.saved, { n: name }));
    setTimeout(() => setSavedMsg(''), 2500);
  };
  const loadDraft = (d: Draft) => {
    const next = sanitizeDoc(d.doc, emptyDoc(today));
    setDoc(next);
    setCustomVat(!(next.vatRate === '' || VAT_PRESETS.includes(next.vatRate)));
    setDraftName(d.name);
  };
  const newDoc = () => {
    if (!window.confirm(s.confirmNew)) return;
    // Giữ thông tin bên bán để lập chứng từ tiếp theo nhanh hơn.
    setDoc((d) => ({ ...emptyDoc(today), type: d.type, seller: d.seller, vatRate: d.vatRate }));
    setDraftName('');
  };

  const n0 = (v: number) => fmtNum(v, locale, 0);
  const canExport = totals.lines.length > 0;
  const party = (p: Party) =>
    [
      p.address.trim() && `${L.address}: ${p.address.trim()}`,
      [p.phone.trim(), p.email.trim()].filter(Boolean).join(' · '),
      p.taxId.trim() && `${L.taxId}: ${p.taxId.trim()}`,
    ].filter(Boolean) as string[];

  return (
    <div class="space-y-6">
      <div class="print:hidden">
        <Note kind="warning">{s.legal}</Note>
      </div>

      <div class="space-y-6 print:hidden">
        <section class="card space-y-4 p-4">
          <div>
            <p class="label">{s.docType}</p>
            <Seg
              label={s.docType}
              value={doc.type}
              options={(['quote', 'receipt', 'retail'] as DocType[]).map((v) => ({
                value: v,
                label: s.types[v],
              }))}
              onChange={(v) => upd({ type: v })}
            />
          </div>
          <div class="grid gap-3 sm:grid-cols-3">
            <TextField
              id="qg-no"
              label={s.number}
              value={doc.number}
              onInput={(v) => upd({ number: v })}
              maxLength={60}
              placeholder={s.numberPh}
            />
            <TextField
              id="qg-date"
              label={s.date}
              type="date"
              value={doc.date}
              onInput={(v) => upd({ date: v })}
            />
            {doc.type === 'quote' && (
              <TextField
                id="qg-valid"
                label={s.validDays}
                value={doc.validDays}
                onInput={(v) => upd({ validDays: v.replace(/\D/g, '').slice(0, 4) })}
                maxLength={4}
              />
            )}
          </div>
        </section>

        <div class="grid gap-4 lg:grid-cols-2">
          <fieldset class="card space-y-3 p-4">
            <legend class="px-1 font-semibold">{s.seller}</legend>
            <TextField id="qg-s-name" label={s.name} value={doc.seller.name} onInput={updSeller('name')} />
            <TextField
              id="qg-s-addr"
              label={s.address}
              value={doc.seller.address}
              onInput={updSeller('address')}
              maxLength={500}
            />
            <div class="grid gap-3 sm:grid-cols-2">
              <TextField
                id="qg-s-phone"
                label={s.phone}
                type="tel"
                value={doc.seller.phone}
                onInput={updSeller('phone')}
                maxLength={60}
              />
              <TextField
                id="qg-s-email"
                label={s.email}
                type="email"
                value={doc.seller.email}
                onInput={updSeller('email')}
              />
              <TextField
                id="qg-s-tax"
                label={s.taxId}
                value={doc.seller.taxId}
                onInput={updSeller('taxId')}
                maxLength={30}
              />
              <TextField
                id="qg-s-bank"
                label={s.bank}
                value={doc.seller.bank}
                onInput={updSeller('bank')}
                maxLength={500}
              />
            </div>
            <div>
              <label class="label" for="qg-logo">
                {s.logo}
              </label>
              <div class="flex flex-wrap items-center gap-3">
                <input
                  ref={fileRef}
                  id="qg-logo"
                  type="file"
                  accept="image/png,image/jpeg"
                  class="text-sm"
                  onChange={onLogo}
                  aria-describedby="qg-logo-hint"
                />
                {logo && (
                  <>
                    <img src={logo.url} alt="" class="h-12 w-auto rounded border bg-white" />
                    <button type="button" class="btn-ghost btn-sm" onClick={() => setLogo(null)}>
                      <Icon name="x" />
                      {s.logoRemove}
                    </button>
                  </>
                )}
              </div>
              <p id="qg-logo-hint" class="hint mt-1">
                {s.logoHint}
              </p>
              <ErrorMessage messages={logoErr} />
            </div>
          </fieldset>

          <fieldset class="card space-y-3 p-4">
            <legend class="px-1 font-semibold">{s.buyer}</legend>
            <TextField id="qg-b-name" label={s.name} value={doc.buyer.name} onInput={updBuyer('name')} />
            <TextField
              id="qg-b-addr"
              label={s.address}
              value={doc.buyer.address}
              onInput={updBuyer('address')}
              maxLength={500}
            />
            <div class="grid gap-3 sm:grid-cols-2">
              <TextField
                id="qg-b-phone"
                label={s.phone}
                type="tel"
                value={doc.buyer.phone}
                onInput={updBuyer('phone')}
                maxLength={60}
              />
              <TextField
                id="qg-b-email"
                label={s.email}
                type="email"
                value={doc.buyer.email}
                onInput={updBuyer('email')}
              />
              <TextField
                id="qg-b-tax"
                label={s.taxId}
                value={doc.buyer.taxId}
                onInput={updBuyer('taxId')}
                maxLength={30}
              />
            </div>
          </fieldset>
        </div>

        <section class="card space-y-3 p-4">
          <h2 class="text-lg font-semibold">{s.items}</h2>
          <div class="text-muted hidden gap-2 text-xs font-semibold md:grid md:grid-cols-[2rem_minmax(0,1fr)_4.5rem_4.5rem_8rem_4.5rem_8rem_2.75rem]">
            <span>#</span>
            <span>{s.itemName}</span>
            <span>{s.unit}</span>
            <span class="text-right">{s.qty}</span>
            <span class="text-right">{s.price}</span>
            <span class="text-right">{s.disc}</span>
            <span class="text-right">{s.amount}</span>
            <span />
          </div>
          <ol class="space-y-3 md:space-y-2">
            {doc.items.map((it, i) => {
              const line = lineById.get(it.id);
              const rl = (x: string) => `${fmt(s.row, { n: i + 1 })} – ${x}`;
              return (
                <li
                  key={it.id}
                  class="border-line grid grid-cols-2 gap-2 border-b pb-3 md:grid-cols-[2rem_minmax(0,1fr)_4.5rem_4.5rem_8rem_4.5rem_8rem_2.75rem] md:items-center md:border-0 md:pb-0"
                >
                  <span class="text-muted col-span-2 text-sm font-semibold md:col-span-1">{i + 1}</span>
                  <input
                    class="field col-span-2 md:col-span-1"
                    type="text"
                    maxLength={500}
                    autoComplete="off"
                    placeholder={s.itemName}
                    aria-label={rl(s.itemName)}
                    value={it.name}
                    onInput={(e) => updItem(it.id, 'name')(e.currentTarget.value)}
                  />
                  <input
                    class="field px-2"
                    type="text"
                    maxLength={30}
                    autoComplete="off"
                    placeholder={s.unit}
                    aria-label={rl(s.unit)}
                    value={it.unit}
                    onInput={(e) => updItem(it.id, 'unit')(e.currentTarget.value)}
                  />
                  <NumCell
                    label={rl(s.qty)}
                    value={it.qty}
                    onInput={updItem(it.id, 'qty')}
                    locale={locale}
                    invalid={badField(it.id, 'qty')}
                  />
                  <NumCell
                    label={rl(s.price)}
                    value={it.price}
                    onInput={updItem(it.id, 'price')}
                    locale={locale}
                    invalid={badField(it.id, 'price')}
                    maxFrac={2}
                  />
                  <NumCell
                    label={rl(s.disc)}
                    value={it.discount}
                    onInput={updItem(it.id, 'discount')}
                    locale={locale}
                    invalid={badField(it.id, 'discount')}
                    maxFrac={2}
                  />
                  <span class="self-center text-right font-mono text-sm" aria-label={rl(s.amount)}>
                    {line ? n0(line.amount) : '—'}
                  </span>
                  <button
                    type="button"
                    class="btn-icon justify-self-end"
                    aria-label={fmt(s.remove, { n: i + 1 })}
                    onClick={() => removeItem(it.id)}
                  >
                    <Icon name="trash" />
                  </button>
                </li>
              );
            })}
          </ol>
          <div class="flex flex-wrap items-center gap-3">
            <button
              type="button"
              class="btn-secondary btn-sm"
              onClick={addItem}
              disabled={doc.items.length >= MAX_ITEMS}
            >
              <Icon name="plus" />
              {s.add}
            </button>
            {doc.items.length >= MAX_ITEMS && <span class="hint">{s.maxItems}</span>}
          </div>
          <ErrorMessage messages={rowErrors} />
        </section>

        <section class="card grid gap-4 p-4 md:grid-cols-2">
          <div class="space-y-3">
            <div>
              <p class="label">{s.vat}</p>
              <Seg
                label={s.vat}
                value={vatSeg}
                options={[
                  { value: 'none', label: s.vatNone },
                  ...VAT_PRESETS.map((v) => ({ value: v, label: `${v}%` })),
                  { value: 'custom', label: s.vatCustom },
                ]}
                onChange={(v) => {
                  if (v === 'custom') {
                    setCustomVat(true);
                    return;
                  }
                  setCustomVat(false);
                  upd({ vatRate: v === 'none' ? '' : v });
                }}
              />
            </div>
            {customVat && (
              <div class="max-w-40">
                <label class="label" for="qg-vat">
                  {s.vatCustomLabel}
                </label>
                <input
                  id="qg-vat"
                  class="field font-mono"
                  type="text"
                  inputMode="decimal"
                  maxLength={8}
                  value={doc.vatRate}
                  onInput={(e) => upd({ vatRate: e.currentTarget.value })}
                />
              </div>
            )}
          </div>
          <div>
            <label class="label" for="qg-notes">
              {s.notes}
            </label>
            <textarea
              id="qg-notes"
              class="field min-h-24 font-sans"
              maxLength={2000}
              placeholder={s.notesPh}
              value={doc.notes}
              onInput={(e) => upd({ notes: e.currentTarget.value })}
            />
          </div>
        </section>

        <ResultTable title={s.totals}>
          {totals.discountTotal > 0 && <ResultRow label={L.grossTotal} value={n0(totals.grossTotal)} muted />}
          {totals.discountTotal > 0 && (
            <ResultRow label={L.discountTotal} value={`−${n0(totals.discountTotal)}`} muted />
          )}
          <ResultRow label={L.subtotal} value={n0(totals.subtotal)} />
          {totals.vatRate != null && (
            <ResultRow label={fmt(L.vat, { r: fmtNum(totals.vatRate, locale, 2) })} value={n0(totals.vat)} />
          )}
          <ResultRow
            label={L.total}
            value={`${n0(totals.total)} ${locale === 'vi' ? 'đ' : 'VND'}`}
            highlight
          />
        </ResultTable>
        {locale === 'vi' && canExport && (
          <p class="text-sm">
            <strong>{L.words}:</strong> {amountInWords(totals.total)}.
          </p>
        )}

        <div class="flex flex-wrap gap-2">
          <button type="button" class="btn-primary" onClick={exportPdf} disabled={busy || !canExport}>
            <Icon name="download" />
            {busy ? s.pdfBusy : s.pdf}
          </button>
          <button type="button" class="btn-secondary" onClick={() => window.print()} disabled={!canExport}>
            <Icon name="file" />
            {s.print}
          </button>
          <button type="button" class="btn-ghost" onClick={newDoc}>
            <Icon name="refresh" />
            {s.newDoc}
          </button>
        </div>
        {!canExport && <p class="hint">{s.empty}</p>}
        <ErrorMessage messages={error} />

        <section class="card space-y-3 p-4">
          <h2 class="text-lg font-semibold">{s.drafts}</h2>
          <div class="flex flex-wrap items-end gap-2">
            <div class="min-w-0 flex-1">
              <label class="label" for="qg-draft">
                {s.draftName}
              </label>
              <input
                id="qg-draft"
                class="field"
                type="text"
                maxLength={80}
                autoComplete="off"
                value={draftName}
                placeholder={doc.number.trim() || `${s.types[doc.type]} ${doc.date}`}
                onInput={(e) => setDraftName(e.currentTarget.value)}
              />
            </div>
            <button type="button" class="btn-secondary" onClick={saveDraft}>
              <Icon name="check" />
              {s.saveDraft}
            </button>
          </div>
          <p class="text-success text-sm" aria-live="polite">
            {savedMsg}
          </p>
          {drafts.length ? (
            <ul class="divide-line divide-y text-sm">
              {drafts.map((d) => (
                <li key={`${d.name}-${d.savedAt}`} class="flex flex-wrap items-center gap-2 py-2">
                  <span class="min-w-0 flex-1 break-words">
                    <strong>{d.name}</strong>
                    <span class="text-muted">
                      {' '}
                      · {s.types[d.doc.type]}
                      {d.savedAt
                        ? ` · ${new Date(d.savedAt).toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-GB')}`
                        : ''}
                    </span>
                  </span>
                  <button type="button" class="btn-secondary btn-sm" onClick={() => loadDraft(d)}>
                    {s.load}
                  </button>
                  <button
                    type="button"
                    class="btn-ghost btn-sm"
                    aria-label={`${s.del} ${d.name}`}
                    onClick={() => setDrafts((list) => list.filter((x) => x !== d))}
                  >
                    <Icon name="trash" />
                    {s.del}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p class="hint">{s.noDrafts}</p>
          )}
          <p class="hint">{s.autosave}</p>
        </section>
      </div>

      {/* Bản xem trước — cũng là phần được in (window.print) */}
      <section aria-label={s.preview} class="space-y-2">
        <div class="print:hidden">
          <h2 class="text-lg font-semibold">{s.preview}</h2>
          <p class="hint">{s.previewHint}</p>
        </div>
        <article class="mx-auto max-w-3xl space-y-4 rounded-lg border bg-white p-6 text-sm text-black print:max-w-none print:border-0 print:p-0">
          <header class="flex gap-4 border-b pb-3">
            {logo && <img src={logo.url} alt="" class="h-14 w-auto max-w-32 object-contain" />}
            <div class="min-w-0">
              {doc.seller.name.trim() && <p class="text-base font-bold break-words">{doc.seller.name}</p>}
              {party(doc.seller).map((x) => (
                <p key={x} class="break-words text-neutral-600">
                  {x}
                </p>
              ))}
              {doc.seller.bank.trim() && (
                <p class="break-words text-neutral-600">
                  {L.bank}: {doc.seller.bank}
                </p>
              )}
            </div>
          </header>
          <div class="text-center">
            <p class="text-xl font-bold">{L.title}</p>
            <p class="text-neutral-600">
              {[doc.number.trim() && `${L.number}: ${doc.number.trim()}`, formatDocDate(doc.date, locale)]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
          {(doc.buyer.name.trim() || party(doc.buyer).length > 0) && (
            <div>
              <p class="break-words">
                <strong>{L.buyer}:</strong> {doc.buyer.name}
              </p>
              {party(doc.buyer).map((x) => (
                <p key={x} class="break-words">
                  {x}
                </p>
              ))}
            </div>
          )}
          <div class="overflow-x-auto">
            <table class="w-full border-collapse text-xs">
              <thead>
                <tr class="bg-neutral-100">
                  <th class="border px-1 py-1">{L.cols.no}</th>
                  <th class="border px-1 py-1 text-left">{L.cols.name}</th>
                  <th class="border px-1 py-1">{L.cols.unit}</th>
                  <th class="border px-1 py-1 text-right">{L.cols.qty}</th>
                  <th class="border px-1 py-1 text-right">{L.cols.price}</th>
                  <th class="border px-1 py-1 text-right">{L.cols.disc}</th>
                  <th class="border px-1 py-1 text-right">{L.cols.amount}</th>
                </tr>
              </thead>
              <tbody>
                {totals.lines.map((l) => (
                  <tr key={l.id}>
                    <td class="border px-1 py-1 text-center">{l.index}</td>
                    <td class="border px-1 py-1 break-words whitespace-pre-wrap">{l.name || '—'}</td>
                    <td class="border px-1 py-1 text-center">{l.unit}</td>
                    <td class="border px-1 py-1 text-right font-mono">{fmtNum(l.qty, locale, 3)}</td>
                    <td class="border px-1 py-1 text-right font-mono">{fmtNum(l.price, locale, 2)}</td>
                    <td class="border px-1 py-1 text-right font-mono">
                      {l.discountPct ? fmtNum(l.discountPct, locale, 2) : ''}
                    </td>
                    <td class="border px-1 py-1 text-right font-mono">{n0(l.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div class="ml-auto max-w-xs space-y-1">
            <p class="flex justify-between gap-4">
              <span>{L.subtotal}</span>
              <span class="font-mono">{n0(totals.subtotal)}</span>
            </p>
            {totals.vatRate != null && (
              <p class="flex justify-between gap-4">
                <span>{fmt(L.vat, { r: fmtNum(totals.vatRate, locale, 2) })}</span>
                <span class="font-mono">{n0(totals.vat)}</span>
              </p>
            )}
            <p class="flex justify-between gap-4 text-base font-bold">
              <span>{L.total}</span>
              <span class="font-mono">{n0(totals.total)}</span>
            </p>
          </div>
          {totals.vatRate == null && <p class="text-neutral-600">{L.noVat}</p>}
          {locale === 'vi' && (
            <p>
              <strong>{L.words}:</strong> {amountInWords(totals.total)}.
            </p>
          )}
          <p class="text-xs text-neutral-600">{L.currency}</p>
          {doc.type === 'quote' && Number(doc.validDays) > 0 && (
            <p>{fmt(L.valid, { n: Number(doc.validDays) })}</p>
          )}
          {doc.notes.trim() && (
            <div>
              <p class="font-bold">{L.notes}:</p>
              <p class="break-words whitespace-pre-wrap">{doc.notes}</p>
            </div>
          )}
          <div class="grid grid-cols-2 gap-4 pt-4 pb-16 text-center">
            {L.sign.map((x) => (
              <div key={x}>
                <p class="font-bold">{x}</p>
                <p class="text-xs text-neutral-600">{L.signHint}</p>
              </div>
            ))}
          </div>
          <p class="border-t pt-2 text-xs text-neutral-600">{L.disclaimer}</p>
        </article>
      </section>
    </div>
  );
}
