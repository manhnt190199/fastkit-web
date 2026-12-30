import { useEffect, useMemo, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { CopyButton } from '@/ui/CopyButton';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t, fmt } from '@/i18n';
import { downloadBlob } from '@/lib/download';
import { formatNumber } from '@/lib/format';
import { normalize } from '@/lib/search/normalize';
import { BANKS_VN, findBankByBin } from '@/config/banks-vn';
import { buildVietQrPayload, MAX_AMOUNT, MAX_MESSAGE, sanitizeMessage, validateVietQr } from '@/lib/vn/vietqr';
import { numberToVietnameseWords } from '@/lib/vn/number-to-words';
import { modulesToPath, renderCard } from './render';

type QrModule = typeof import('uqr');

const T = {
  vi: {
    search: 'Tìm ngân hàng',
    searchPh: 'Gõ tên hoặc mã, VD: vietcom, mb, tech…',
    bank: 'Ngân hàng / ví nhận tiền',
    noBank: 'Không tìm thấy ngân hàng phù hợp.',
    target: 'Chuyển tới',
    toAccount: 'Số tài khoản',
    toCard: 'Số thẻ',
    account: 'Số tài khoản nhận',
    card: 'Số thẻ nhận',
    accountHint: 'Chỉ gồm chữ số (6–19 số), không có dấu cách.',
    cardHint: 'Số thẻ ATM nội địa 16–19 chữ số.',
    holder: 'Tên chủ tài khoản (không bắt buộc)',
    holderHint: 'Chỉ in kèm trên ảnh tải về để người chuyển đối chiếu — không nằm trong mã QR.',
    amount: 'Số tiền (không bắt buộc)',
    amountHint: 'Để trống: người chuyển tự nhập số tiền.',
    message: 'Nội dung chuyển khoản (không bắt buộc)',
    messageHint: `Tối đa ${MAX_MESSAGE} ký tự, không dấu.`,
    messageClean: 'Nội dung trong mã QR: “{v}”. Dấu tiếng Việt và ký tự đặc biệt đã được bỏ vì nhiều ứng dụng ngân hàng không nhận chúng.',
    messageCut: `Đã cắt bớt còn ${MAX_MESSAGE} ký tự.`,
    errBin: 'Hãy chọn ngân hàng.',
    errAccount: 'Số tài khoản phải gồm 6–19 chữ số.',
    errCard: 'Số thẻ phải gồm 16–19 chữ số.',
    errAmount: `Số tiền phải là số nguyên dương, tối đa ${formatNumber(MAX_AMOUNT, 'vi')} đ.`,
    warning:
      'Mã QR chỉ chứa ngân hàng và số tài khoản, KHÔNG chứa tên người nhận. Luôn kiểm tra tên người nhận hiển thị trên ứng dụng ngân hàng trước khi xác nhận chuyển tiền.',
    preview: 'Mã QR',
    qrLabel: 'Mã QR chuyển khoản tới {bank} – {acc}',
    payload: 'Chuỗi dữ liệu trong mã QR (để kiểm tra)',
    copyPayload: 'Sao chép chuỗi',
    downloadPng: 'Tải ảnh PNG',
    staticQr: 'QR tĩnh (người chuyển tự nhập số tiền)',
    dynamicQr: 'QR có sẵn số tiền',
    fillIn: 'Nhập ngân hàng và số tài khoản để tạo mã.',
    accLine: 'STK: {acc}',
    cardLine: 'Số thẻ: {acc}',
    amountLine: 'Số tiền: {amount} đ',
    msgLine: 'Nội dung: {msg}',
    file: 'vietqr',
  },
  en: {
    search: 'Find a bank',
    searchPh: 'Type a name or code, e.g. vietcom, mb, tech…',
    bank: 'Receiving bank / e-wallet',
    noBank: 'No matching bank.',
    target: 'Send to',
    toAccount: 'Account number',
    toCard: 'Card number',
    account: 'Receiving account number',
    card: 'Receiving card number',
    accountHint: 'Digits only (6–19), no spaces.',
    cardHint: 'Domestic ATM card number, 16–19 digits.',
    holder: 'Account holder name (optional)',
    holderHint: 'Only printed on the downloaded image so the payer can double-check — it is not stored in the QR code.',
    amount: 'Amount in VND (optional)',
    amountHint: 'Leave empty to let the payer enter the amount.',
    message: 'Transfer note (optional)',
    messageHint: `Up to ${MAX_MESSAGE} characters, no accents.`,
    messageClean: 'Note inside the QR code: “{v}”. Vietnamese accents and special characters were removed because many banking apps reject them.',
    messageCut: `Shortened to ${MAX_MESSAGE} characters.`,
    errBin: 'Please choose a bank.',
    errAccount: 'The account number must be 6–19 digits.',
    errCard: 'The card number must be 16–19 digits.',
    errAmount: `The amount must be a positive whole number up to ${formatNumber(MAX_AMOUNT, 'en')} VND.`,
    warning:
      'The QR code only contains the bank and account number — NOT the recipient’s name. Always check the recipient name shown in your banking app before confirming a transfer.',
    preview: 'QR code',
    qrLabel: 'Bank transfer QR code for {bank} – {acc}',
    payload: 'Raw data inside the QR code (for checking)',
    copyPayload: 'Copy data',
    downloadPng: 'Download PNG',
    staticQr: 'Static QR (payer enters the amount)',
    dynamicQr: 'QR with a preset amount',
    fillIn: 'Enter a bank and an account number to create the code.',
    accLine: 'Account: {acc}',
    cardLine: 'Card: {acc}',
    amountLine: 'Amount: {amount} VND',
    msgLine: 'Note: {msg}',
    file: 'vietqr',
  },
} as const;

export default function Tool({ locale }: ToolProps) {
  const s = T[locale];
  const ui = t(locale).ui;
  const [query, setQuery] = useState('');
  const [bin, setBin] = useState('');
  const [service, setService] = useState<'account' | 'card'>('account');
  const [account, setAccount] = useState('');
  const [holder, setHolder] = useState('');
  const [amountText, setAmountText] = useState('');
  const [message, setMessage] = useState('');
  const [qrLib, setQrLib] = useState<QrModule | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // uqr chỉ được tải khi mở công cụ này.
  useEffect(() => {
    let alive = true;
    import('uqr')
      .then((m) => alive && setQrLib(m))
      .catch((e) => alive && setError(describeError(e, ui)));
    return () => {
      alive = false;
    };
  }, []);

  const bank = findBankByBin(bin);
  const filtered = useMemo(() => {
    const q = normalize(query);
    if (!q) return BANKS_VN;
    return BANKS_VN.filter((b) => normalize([b.short, b.name, b.bin, ...(b.aka ?? [])].join(' ')).includes(q));
  }, [query]);
  // Luôn giữ ngân hàng đang chọn trong danh sách để ô chọn không tự nhảy sang ngân hàng khác.
  const options = bank && !filtered.includes(bank) ? [bank, ...filtered] : filtered;

  const accountDigits = account.replace(/[\s.-]/g, '');
  const amountDigits = amountText.replace(/[^\d]/g, '');
  const amount = amountDigits ? Number(amountDigits) : null;
  const msg = useMemo(() => sanitizeMessage(message), [message]);

  const input = { bin, accountNumber: accountDigits, amount, message: msg.value, service };
  const errs = validateVietQr(input);
  const ready = errs.length === 0;
  const payload = ready ? buildVietQrPayload(input) : '';
  const qr = useMemo(
    () => (payload && qrLib ? qrLib.encode(payload, { ecc: 'M', border: 4 }) : null),
    [payload, qrLib],
  );

  const fieldErrors: string[] = [];
  if (accountDigits && errs.includes('account')) fieldErrors.push(service === 'card' ? s.errCard : s.errAccount);
  if (amountDigits && errs.includes('amount')) fieldErrors.push(s.errAmount);
  if (accountDigits && errs.includes('bin')) fieldErrors.push(s.errBin);

  const amountShown = amount ? formatNumber(amount, locale) : '';

  const download = async () => {
    if (!qr || !bank) return;
    setBusy(true);
    setError(null);
    try {
      const canvas = await renderCard(qr.data, {
        bank: `${bank.short} – ${bank.name}`,
        account: fmt(service === 'card' ? s.cardLine : s.accLine, { acc: accountDigits }),
        holder: holder.trim().slice(0, 60) || undefined,
        amount: amount ? fmt(s.amountLine, { amount: amountShown }) : undefined,
        message: msg.value ? fmt(s.msgLine, { msg: msg.value }) : undefined,
      });
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
      if (!blob) throw Object.assign(new Error('toBlob'), { code: 'unsupported' });
      downloadBlob(blob, `${s.file}-${bank.short}-${accountDigits}.png`);
    } catch (e) {
      setError(describeError(e, ui));
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setAccount('');
    setHolder('');
    setAmountText('');
    setMessage('');
    setError(null);
  };

  return (
    <div class="grid gap-6 lg:grid-cols-[1fr_minmax(0,22rem)]">
      <div class="space-y-4">
        <div class="grid gap-3 sm:grid-cols-2">
          <div>
            <label class="label" for="vq-search">
              {s.search}
            </label>
            <input
              id="vq-search"
              class="field"
              type="search"
              autoComplete="off"
              value={query}
              placeholder={s.searchPh}
              onInput={(e) => setQuery(e.currentTarget.value)}
            />
          </div>
          <div>
            <label class="label" for="vq-bank">
              {s.bank}
            </label>
            <select id="vq-bank" class="field" value={bin} onChange={(e) => setBin(e.currentTarget.value)}>
              <option value="">—</option>
              {options.map((b) => (
                <option key={b.bin} value={b.bin}>
                  {b.short} – {b.name}
                </option>
              ))}
            </select>
            {options.length === 0 && <p class="hint mt-1">{s.noBank}</p>}
          </div>
        </div>

        <div role="group" aria-label={s.target} class="seg">
          <button type="button" aria-pressed={service === 'account'} onClick={() => setService('account')}>
            {s.toAccount}
          </button>
          <button type="button" aria-pressed={service === 'card'} onClick={() => setService('card')}>
            {s.toCard}
          </button>
        </div>

        <div>
          <label class="label" for="vq-acc">
            {service === 'card' ? s.card : s.account}
          </label>
          <input
            id="vq-acc"
            class="field font-mono"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={30}
            value={account}
            aria-describedby="vq-acc-hint"
            onInput={(e) => setAccount(e.currentTarget.value)}
          />
          <p id="vq-acc-hint" class="hint mt-1">
            {service === 'card' ? s.cardHint : s.accountHint}
          </p>
        </div>

        <div>
          <label class="label" for="vq-holder">
            {s.holder}
          </label>
          <input
            id="vq-holder"
            class="field"
            type="text"
            autoComplete="off"
            maxLength={60}
            value={holder}
            aria-describedby="vq-holder-hint"
            onInput={(e) => setHolder(e.currentTarget.value)}
          />
          <p id="vq-holder-hint" class="hint mt-1">
            {s.holderHint}
          </p>
        </div>

        <div>
          <label class="label" for="vq-amount">
            {s.amount}
          </label>
          <input
            id="vq-amount"
            class="field font-mono"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={20}
            value={amountText}
            aria-describedby="vq-amount-hint"
            onInput={(e) => setAmountText(e.currentTarget.value)}
          />
          <p id="vq-amount-hint" class="hint mt-1">
            {amount && !errs.includes('amount')
              ? locale === 'vi'
                ? `${amountShown} đ — ${numberToVietnameseWords(BigInt(amount), { suffix: 'đồng' })}`
                : `${amountShown} VND`
              : s.amountHint}
          </p>
        </div>

        <div>
          <label class="label" for="vq-msg">
            {s.message}
          </label>
          <input
            id="vq-msg"
            class="field"
            type="text"
            autoComplete="off"
            maxLength={120}
            value={message}
            aria-describedby="vq-msg-hint"
            onInput={(e) => setMessage(e.currentTarget.value)}
          />
          <p id="vq-msg-hint" class="hint mt-1" aria-live="polite">
            {msg.changed && msg.value ? fmt(s.messageClean, { v: msg.value }) : s.messageHint}
            {msg.truncated ? ` ${s.messageCut}` : ''}
          </p>
        </div>

        <ErrorMessage messages={fieldErrors} />

        <div class="alert-warning" role="note">
          <Icon name="alert" class="mt-0.5 shrink-0" />
          <p>{s.warning}</p>
        </div>
      </div>

      <section class="card space-y-4 p-4" aria-live="polite" aria-label={s.preview}>
        {qr && bank ? (
          <>
            <svg
              viewBox={`0 0 ${qr.size} ${qr.size}`}
              class="mx-auto block aspect-square w-full max-w-72 rounded-lg bg-white"
              shape-rendering="crispEdges"
              role="img"
              aria-label={fmt(s.qrLabel, { bank: bank.short, acc: accountDigits })}
            >
              <rect width={qr.size} height={qr.size} fill="#ffffff" />
              <path d={modulesToPath(qr.data)} fill="#000000" />
            </svg>
            <div class="text-center">
              <p class="font-semibold">{bank.short}</p>
              <p class="font-mono text-lg font-semibold break-all">{accountDigits}</p>
              {holder.trim() && <p>{holder.trim()}</p>}
              <p class="hint">{amount ? `${amountShown} ${locale === 'vi' ? 'đ' : 'VND'}` : s.staticQr}</p>
              {msg.value && <p class="hint break-words">{msg.value}</p>}
            </div>
            <div class="flex flex-wrap justify-center gap-2">
              <button type="button" class="btn-primary" disabled={busy} onClick={download}>
                <Icon name="download" />
                {s.downloadPng}
              </button>
              <button type="button" class="btn-ghost" onClick={reset}>
                <Icon name="refresh" />
                {ui.reset}
              </button>
            </div>
            <details class="text-sm">
              <summary class="cursor-pointer font-semibold">{s.payload}</summary>
              <p class="bg-surface-2 mt-2 rounded-lg p-2 font-mono text-xs break-all">{payload}</p>
              <div class="mt-2">
                <CopyButton text={payload} locale={locale} class="btn-secondary btn-sm" label={s.copyPayload} />
              </div>
            </details>
          </>
        ) : (
          <div class="text-muted flex min-h-60 flex-col items-center justify-center gap-2 text-center text-sm">
            <Icon name="qr" size={40} />
            <p>{s.fillIn}</p>
          </div>
        )}
        <ErrorMessage messages={error} />
      </section>
    </div>
  );
}
