import { useEffect, useMemo, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { CopyButton } from '@/ui/CopyButton';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { describeError } from '@/ui/errors';
import { t, fmt } from '@/i18n';
import { downloadBlob } from '@/lib/download';
import { formatNumber } from '@/lib/format';
import { Note, Seg } from '@/lib/calc-kit/ui';
import { useStored } from '@/lib/calc-kit/storage';
import { modulesToPath } from '@/tools/vietnam/vietqr/render';
import {
  MAX_BYTES,
  buildMailto,
  buildSms,
  buildTel,
  buildVCard,
  buildWifi,
  cleanPhone,
  contrastRatio,
  isEmail,
  isHexColor,
  isInverted,
  normalizeUrl,
  qrSvg,
  utf8Length,
  type QrKind,
  type VCardInput,
  type WifiAuth,
} from './logic';

type QrModule = typeof import('uqr');
type Ecc = 'L' | 'M' | 'Q' | 'H';

const T = {
  vi: {
    kind: 'Loại nội dung',
    kinds: { url: 'Liên kết', text: 'Văn bản', wifi: 'Wi-Fi', vcard: 'Danh thiếp', email: 'Email', sms: 'SMS', phone: 'Điện thoại' },
    url: 'Địa chỉ trang web (URL)',
    urlAdded: 'Đã tự thêm “https://” vào đầu liên kết.',
    text: 'Nội dung văn bản',
    ssid: 'Tên mạng Wi-Fi (SSID)',
    password: 'Mật khẩu Wi-Fi',
    auth: 'Bảo mật',
    authWpa: 'WPA/WPA2/WPA3',
    authWep: 'WEP',
    authNone: 'Không mật khẩu',
    hidden: 'Mạng ẩn (không phát tên)',
    lastName: 'Họ',
    firstName: 'Tên (gồm tên đệm)',
    org: 'Công ty / tổ chức',
    title: 'Chức danh',
    mobile: 'Di động',
    workPhone: 'Điện thoại cơ quan',
    email: 'Email',
    website: 'Website',
    address: 'Địa chỉ',
    note: 'Ghi chú',
    to: 'Gửi tới (email)',
    subject: 'Tiêu đề',
    body: 'Nội dung thư',
    phone: 'Số điện thoại',
    message: 'Nội dung tin nhắn',
    design: 'Tuỳ chỉnh mã',
    ecc: 'Mức sửa lỗi',
    eccHint: 'L ~7%, M ~15%, Q ~25%, H ~30% dữ liệu có thể khôi phục khi mã bị bẩn, che. Mức cao hơn → mã dày hơn.',
    size: 'Kích thước ảnh PNG',
    fg: 'Màu mã',
    bg: 'Màu nền',
    border: 'Viền trắng (quiet zone): {n} ô',
    borderWarn: 'Viền dưới 2 ô khiến nhiều máy quét khó nhận mã. Tiêu chuẩn khuyến nghị 4 ô.',
    lowContrast: 'Độ tương phản giữa hai màu thấp ({r}:1) — mã có thể không quét được. Nên dùng màu mã đậm trên nền sáng.',
    inverted: 'Màu mã đang sáng hơn màu nền (mã đảo màu). Nhiều ứng dụng quét không đọc được kiểu này.',
    preview: 'Mã QR',
    png: 'Tải PNG',
    svg: 'Tải SVG',
    payload: 'Dữ liệu trong mã QR',
    copyPayload: 'Sao chép dữ liệu',
    info: 'Phiên bản {v} · {n} × {n} ô · {b} byte',
    pngSize: 'Ảnh PNG: {px} × {px} px',
    fillIn: 'Nhập nội dung để tạo mã QR.',
    errEmail: 'Địa chỉ email chưa đúng định dạng.',
    errPhone: 'Hãy nhập số điện thoại.',
    errTooLong: 'Nội dung quá dài: {b} byte, tối đa {max} byte ở mức sửa lỗi {ecc}. Hãy rút gọn hoặc chọn mức sửa lỗi thấp hơn.',
    errSsid: 'Hãy nhập tên mạng Wi-Fi.',
    wifiNote: 'Mật khẩu Wi-Fi nằm nguyên văn trong mã QR — ai quét được mã đều xem được mật khẩu.',
    vietqr: 'Cần mã QR nhận tiền chuyển khoản ngân hàng? Dùng',
    vietqrLink: 'Tạo mã QR chuyển khoản (VietQR)',
    vietqrHref: '/tao-ma-qr-chuyen-khoan',
    privacy: 'Mã QR được tạo ngay trên trình duyệt, nội dung (kể cả mật khẩu Wi-Fi) không gửi đi đâu và không được lưu lại.',
    file: 'ma-qr',
    qrLabel: 'Mã QR ({kind})',
  },
  en: {
    kind: 'Content type',
    kinds: { url: 'Link', text: 'Text', wifi: 'Wi-Fi', vcard: 'Contact', email: 'Email', sms: 'SMS', phone: 'Phone' },
    url: 'Website address (URL)',
    urlAdded: '“https://” was added to the start of the link.',
    text: 'Text',
    ssid: 'Wi-Fi network name (SSID)',
    password: 'Wi-Fi password',
    auth: 'Security',
    authWpa: 'WPA/WPA2/WPA3',
    authWep: 'WEP',
    authNone: 'No password',
    hidden: 'Hidden network',
    lastName: 'Last name',
    firstName: 'First name',
    org: 'Company / organisation',
    title: 'Job title',
    mobile: 'Mobile',
    workPhone: 'Work phone',
    email: 'Email',
    website: 'Website',
    address: 'Address',
    note: 'Note',
    to: 'To (email)',
    subject: 'Subject',
    body: 'Message',
    phone: 'Phone number',
    message: 'Text message',
    design: 'Customise',
    ecc: 'Error correction',
    eccHint: 'L ~7%, M ~15%, Q ~25%, H ~30% of the code can be recovered if it is dirty or covered. Higher levels make denser codes.',
    size: 'PNG size',
    fg: 'Code colour',
    bg: 'Background colour',
    border: 'Quiet zone: {n} modules',
    borderWarn: 'A quiet zone below 2 modules makes the code hard to scan. The standard recommends 4.',
    lowContrast: 'Low contrast between the colours ({r}:1) — the code may not scan. Use a dark code on a light background.',
    inverted: 'The code colour is lighter than the background (inverted). Many scanner apps cannot read this.',
    preview: 'QR code',
    png: 'Download PNG',
    svg: 'Download SVG',
    payload: 'Data inside the QR code',
    copyPayload: 'Copy data',
    info: 'Version {v} · {n} × {n} modules · {b} bytes',
    pngSize: 'PNG image: {px} × {px} px',
    fillIn: 'Enter some content to create a QR code.',
    errEmail: 'The email address does not look valid.',
    errPhone: 'Please enter a phone number.',
    errTooLong: 'Too long: {b} bytes, the limit is {max} bytes at error correction {ecc}. Shorten it or choose a lower level.',
    errSsid: 'Please enter the Wi-Fi network name.',
    wifiNote: 'The Wi-Fi password is stored as plain text in the QR code — anyone who scans it can see the password.',
    vietqr: 'Need a QR code for Vietnamese bank transfers? Use the',
    vietqrLink: 'VietQR generator',
    vietqrHref: '/en/vietqr-generator',
    privacy: 'QR codes are created in your browser. The content (including Wi-Fi passwords) is never uploaded or stored.',
    file: 'qr-code',
    qrLabel: 'QR code ({kind})',
  },
} as const;

const KINDS: QrKind[] = ['url', 'text', 'wifi', 'vcard', 'email', 'sms', 'phone'];
const SIZES = [256, 512, 768, 1024, 2048];

interface Opts {
  kind: QrKind;
  ecc: Ecc;
  size: number;
  fg: string;
  bg: string;
  border: number;
}
const DEFAULTS: Opts = { kind: 'url', ecc: 'M', size: 512, fg: '#000000', bg: '#ffffff', border: 4 };

function sanitizeOpts(raw: unknown, d: Opts): Opts {
  const v = (raw && typeof raw === 'object' ? raw : {}) as Partial<Opts>;
  return {
    kind: KINDS.includes(v.kind as QrKind) ? (v.kind as QrKind) : d.kind,
    ecc: ['L', 'M', 'Q', 'H'].includes(v.ecc as string) ? (v.ecc as Ecc) : d.ecc,
    size: SIZES.includes(v.size as number) ? (v.size as number) : d.size,
    fg: typeof v.fg === 'string' && isHexColor(v.fg) ? v.fg : d.fg,
    bg: typeof v.bg === 'string' && isHexColor(v.bg) ? v.bg : d.bg,
    border: typeof v.border === 'number' && v.border >= 0 && v.border <= 10 ? Math.round(v.border) : d.border,
  };
}

const EMPTY_VCARD: VCardInput = {
  lastName: '',
  firstName: '',
  org: '',
  title: '',
  mobile: '',
  workPhone: '',
  email: '',
  website: '',
  address: '',
  note: '',
};

function Field(p: {
  id: string;
  label: string;
  value: string;
  onInput: (v: string) => void;
  type?: 'text' | 'tel' | 'email' | 'date';
  multiline?: boolean;
  maxLength?: number;
  inputMode?: 'text' | 'tel' | 'email' | 'url';
  placeholder?: string;
  class?: string;
}) {
  return (
    <div class={p.class}>
      <label class="label" for={p.id}>
        {p.label}
      </label>
      {p.multiline ? (
        <textarea
          id={p.id}
          class="field min-h-28 font-sans"
          maxLength={p.maxLength ?? 2000}
          value={p.value}
          onInput={(e) => p.onInput(e.currentTarget.value)}
        />
      ) : (
        <input
          id={p.id}
          class="field"
          type={(p.type ?? 'text') as 'text'}
          autoComplete="off"
          spellcheck={false}
          inputMode={p.inputMode}
          placeholder={p.placeholder}
          maxLength={p.maxLength ?? 500}
          value={p.value}
          onInput={(e) => p.onInput(e.currentTarget.value)}
        />
      )}
    </div>
  );
}

export default function Tool({ locale }: ToolProps) {
  const s = T[locale];
  const ui = t(locale).ui;
  const [opts, setOpts] = useStored<Opts>('qr-code-generator:opts', DEFAULTS, sanitizeOpts);
  const set = <K extends keyof Opts>(k: K, v: Opts[K]) => setOpts((o) => ({ ...o, [k]: v }));

  const [url, setUrl] = useState('');
  const [text, setText] = useState('');
  const [wifi, setWifi] = useState({ ssid: '', password: '', auth: 'WPA' as WifiAuth, hidden: false });
  const [vcard, setVcard] = useState<VCardInput>(EMPTY_VCARD);
  const [mail, setMail] = useState({ to: '', subject: '', body: '' });
  const [sms, setSms] = useState({ phone: '', message: '' });
  const [phone, setPhone] = useState('');
  const [qrLib, setQrLib] = useState<QrModule | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    import('uqr')
      .then((m) => alive && setQrLib(m))
      .catch((e) => alive && setError(describeError(e, ui)));
    return () => {
      alive = false;
    };
  }, []);

  const urlNorm = normalizeUrl(url);
  const built = useMemo((): { payload: string; error?: string } => {
    switch (opts.kind) {
      case 'url':
        return { payload: urlNorm.value };
      case 'text':
        return { payload: text };
      case 'wifi':
        if (!wifi.ssid) return { payload: '', error: wifi.password ? s.errSsid : undefined };
        return { payload: buildWifi(wifi) };
      case 'vcard': {
        const any = Object.values(vcard).some((v) => v.trim());
        if (!any) return { payload: '' };
        if (vcard.email.trim() && !isEmail(vcard.email)) return { payload: '', error: s.errEmail };
        return { payload: buildVCard(vcard, locale === 'vi') };
      }
      case 'email':
        if (!mail.to.trim()) return { payload: '' };
        if (!isEmail(mail.to)) return { payload: '', error: s.errEmail };
        return { payload: buildMailto(mail.to, mail.subject, mail.body) };
      case 'sms':
        if (!cleanPhone(sms.phone)) return { payload: '', error: sms.message ? s.errPhone : undefined };
        return { payload: buildSms(sms.phone, sms.message) };
      case 'phone':
        return { payload: cleanPhone(phone) ? buildTel(phone) : '' };
    }
  }, [opts.kind, urlNorm.value, text, wifi, vcard, mail, sms, phone, locale, s]);

  const payload = built.payload;
  const bytes = payload ? utf8Length(payload) : 0;
  const tooLong = bytes > MAX_BYTES[opts.ecc];
  const qr = useMemo(() => {
    if (!payload || !qrLib || tooLong) return null;
    try {
      return qrLib.encode(payload, { ecc: opts.ecc, border: opts.border });
    } catch {
      return null;
    }
  }, [payload, qrLib, tooLong, opts.ecc, opts.border]);

  const path = useMemo(() => (qr ? modulesToPath(qr.data) : ''), [qr]);
  const contrast = contrastRatio(opts.fg, opts.bg);
  const inverted = isInverted(opts.fg, opts.bg);
  const scale = qr ? Math.max(1, Math.floor(opts.size / qr.size)) : 1;
  const pngPx = qr ? qr.size * scale : 0;

  const downloadPng = () => {
    if (!qr) return;
    const canvas = document.createElement('canvas');
    canvas.width = pngPx;
    canvas.height = pngPx;
    const ctx = canvas.getContext('2d');
    if (!ctx) return setError(ui.errors.unsupportedBrowser);
    ctx.fillStyle = opts.bg;
    ctx.fillRect(0, 0, pngPx, pngPx);
    ctx.fillStyle = opts.fg;
    qr.data.forEach((row, y) => row.forEach((on, x) => on && ctx.fillRect(x * scale, y * scale, scale, scale)));
    canvas.toBlob((b) => (b ? downloadBlob(b, `${s.file}-${opts.kind}.png`) : setError(ui.errors.unsupportedBrowser)), 'image/png');
  };
  const downloadSvg = () => {
    if (!qr) return;
    const svg = qrSvg(path, qr.size, opts.size, opts.fg, opts.bg);
    downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), `${s.file}-${opts.kind}.svg`);
  };

  const errors = [built.error, tooLong ? fmt(s.errTooLong, { b: bytes, max: MAX_BYTES[opts.ecc], ecc: opts.ecc }) : null, error];
  const vc = (k: keyof VCardInput) => (v: string) => setVcard((o) => ({ ...o, [k]: v }));

  return (
    <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
      <div class="space-y-5">
        <div>
          <p class="label">{s.kind}</p>
          <Seg
            label={s.kind}
            value={opts.kind}
            options={KINDS.map((k) => ({ value: k, label: s.kinds[k] }))}
            onChange={(k) => set('kind', k)}
          />
        </div>

        <div class="space-y-3">
          {opts.kind === 'url' && (
            <div>
              <Field id="qr-url" label={s.url} value={url} onInput={setUrl} inputMode="url" placeholder="https://example.com" maxLength={2000} />
              {urlNorm.added && <p class="hint mt-1">{s.urlAdded}</p>}
            </div>
          )}
          {opts.kind === 'text' && <Field id="qr-text" label={s.text} value={text} onInput={setText} multiline maxLength={3000} />}
          {opts.kind === 'wifi' && (
            <>
              <Field id="qr-ssid" label={s.ssid} value={wifi.ssid} onInput={(v) => setWifi((w) => ({ ...w, ssid: v }))} maxLength={64} />
              <div>
                <p class="label">{s.auth}</p>
                <Seg
                  label={s.auth}
                  value={wifi.auth}
                  options={[
                    { value: 'WPA', label: s.authWpa },
                    { value: 'WEP', label: s.authWep },
                    { value: 'nopass', label: s.authNone },
                  ]}
                  onChange={(a) => setWifi((w) => ({ ...w, auth: a }))}
                />
              </div>
              {wifi.auth !== 'nopass' && (
                <Field
                  id="qr-pass"
                  label={s.password}
                  value={wifi.password}
                  onInput={(v) => setWifi((w) => ({ ...w, password: v }))}
                  maxLength={63}
                />
              )}
              <label class="check">
                <input type="checkbox" checked={wifi.hidden} onChange={(e) => setWifi((w) => ({ ...w, hidden: e.currentTarget.checked }))} />
                {s.hidden}
              </label>
              {wifi.auth !== 'nopass' && <Note kind="warning">{s.wifiNote}</Note>}
            </>
          )}
          {opts.kind === 'vcard' && (
            <div class="grid gap-3 sm:grid-cols-2">
              <Field id="qr-ln" label={s.lastName} value={vcard.lastName} onInput={vc('lastName')} maxLength={80} />
              <Field id="qr-fn" label={s.firstName} value={vcard.firstName} onInput={vc('firstName')} maxLength={80} />
              <Field id="qr-org" label={s.org} value={vcard.org} onInput={vc('org')} maxLength={120} />
              <Field id="qr-title" label={s.title} value={vcard.title} onInput={vc('title')} maxLength={80} />
              <Field id="qr-mob" label={s.mobile} value={vcard.mobile} onInput={vc('mobile')} type="tel" inputMode="tel" maxLength={30} />
              <Field id="qr-wp" label={s.workPhone} value={vcard.workPhone} onInput={vc('workPhone')} type="tel" inputMode="tel" maxLength={30} />
              <Field id="qr-em" label={s.email} value={vcard.email} onInput={vc('email')} type="email" inputMode="email" maxLength={120} />
              <Field id="qr-web" label={s.website} value={vcard.website} onInput={vc('website')} inputMode="url" maxLength={200} />
              <Field id="qr-adr" label={s.address} value={vcard.address} onInput={vc('address')} maxLength={200} class="sm:col-span-2" />
              <Field id="qr-note" label={s.note} value={vcard.note} onInput={vc('note')} maxLength={300} class="sm:col-span-2" />
            </div>
          )}
          {opts.kind === 'email' && (
            <>
              <Field id="qr-to" label={s.to} value={mail.to} onInput={(v) => setMail((m) => ({ ...m, to: v }))} type="email" inputMode="email" maxLength={120} />
              <Field id="qr-sub" label={s.subject} value={mail.subject} onInput={(v) => setMail((m) => ({ ...m, subject: v }))} maxLength={200} />
              <Field id="qr-body" label={s.body} value={mail.body} onInput={(v) => setMail((m) => ({ ...m, body: v }))} multiline maxLength={1000} />
            </>
          )}
          {opts.kind === 'sms' && (
            <>
              <Field id="qr-sms-p" label={s.phone} value={sms.phone} onInput={(v) => setSms((m) => ({ ...m, phone: v }))} type="tel" inputMode="tel" maxLength={30} />
              <Field id="qr-sms-m" label={s.message} value={sms.message} onInput={(v) => setSms((m) => ({ ...m, message: v }))} multiline maxLength={500} />
            </>
          )}
          {opts.kind === 'phone' && (
            <Field id="qr-tel" label={s.phone} value={phone} onInput={setPhone} type="tel" inputMode="tel" maxLength={30} />
          )}
        </div>

        <fieldset class="card space-y-4 p-4">
          <legend class="px-1 font-semibold">{s.design}</legend>
          <div>
            <p class="label">{s.ecc}</p>
            <Seg
              label={s.ecc}
              value={opts.ecc}
              options={(['L', 'M', 'Q', 'H'] as const).map((e) => ({ value: e, label: e }))}
              onChange={(e) => set('ecc', e)}
            />
            <p class="hint mt-1">{s.eccHint}</p>
          </div>
          <div class="grid gap-3 sm:grid-cols-3">
            <div>
              <label class="label" for="qr-size">
                {s.size}
              </label>
              <select id="qr-size" class="field" value={opts.size} onChange={(e) => set('size', Number(e.currentTarget.value))}>
                {SIZES.map((n) => (
                  <option key={n} value={n}>
                    {n} px
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label class="label" for="qr-fg">
                {s.fg}
              </label>
              <input id="qr-fg" type="color" class="field h-11 cursor-pointer p-1" value={opts.fg} onInput={(e) => set('fg', e.currentTarget.value)} />
            </div>
            <div>
              <label class="label" for="qr-bg">
                {s.bg}
              </label>
              <input id="qr-bg" type="color" class="field h-11 cursor-pointer p-1" value={opts.bg} onInput={(e) => set('bg', e.currentTarget.value)} />
            </div>
          </div>
          <div>
            <label class="label" for="qr-border">
              {fmt(s.border, { n: opts.border })}
            </label>
            <input
              id="qr-border"
              type="range"
              min={0}
              max={10}
              value={opts.border}
              class="accent-primary h-11 w-full cursor-pointer"
              onInput={(e) => set('border', Number(e.currentTarget.value))}
            />
          </div>
          {opts.border < 2 && <Note kind="warning">{s.borderWarn}</Note>}
          {inverted ? (
            <Note kind="warning">{s.inverted}</Note>
          ) : (
            contrast < 4 && <Note kind="warning">{fmt(s.lowContrast, { r: formatNumber(contrast, locale, 1) })}</Note>
          )}
        </fieldset>

        <p class="text-sm">
          {s.vietqr} <a href={s.vietqrHref}>{s.vietqrLink}</a>.
        </p>
      </div>

      <section class="card space-y-4 p-4 lg:self-start" aria-live="polite" aria-label={s.preview}>
        {qr ? (
          <>
            <svg
              viewBox={`0 0 ${qr.size} ${qr.size}`}
              class="mx-auto block aspect-square w-full max-w-72 rounded-lg"
              shape-rendering="crispEdges"
              role="img"
              aria-label={fmt(s.qrLabel, { kind: s.kinds[opts.kind] })}
            >
              <rect width={qr.size} height={qr.size} fill={opts.bg} />
              <path d={path} fill={opts.fg} />
            </svg>
            <p class="hint text-center">
              {fmt(s.info, { v: qr.version, n: qr.size, b: bytes })}
              <br />
              {fmt(s.pngSize, { px: pngPx })}
            </p>
            <div class="flex flex-wrap justify-center gap-2">
              <button type="button" class="btn-primary" onClick={downloadPng}>
                <Icon name="download" />
                {s.png}
              </button>
              <button type="button" class="btn-secondary" onClick={downloadSvg}>
                <Icon name="download" />
                {s.svg}
              </button>
            </div>
            <details class="text-sm">
              <summary class="cursor-pointer font-semibold">{s.payload}</summary>
              <p class="bg-surface-2 mt-2 rounded-lg p-2 font-mono text-xs break-all whitespace-pre-wrap">{payload}</p>
              <div class="mt-2">
                <CopyButton text={payload} locale={locale} class="btn-secondary btn-sm" label={s.copyPayload} />
              </div>
            </details>
          </>
        ) : (
          <div class="text-muted flex min-h-60 flex-col items-center justify-center gap-2 text-center text-sm">
            <Icon name="ca-qr" size={40} />
            <p>{s.fillIn}</p>
          </div>
        )}
        <ErrorMessage messages={errors.filter((x): x is string => !!x)} />
        <p class="hint flex items-start gap-1.5">
          <Icon name="shield" size={16} class="mt-1 shrink-0" />
          {s.privacy}
        </p>
      </section>
    </div>
  );
}
