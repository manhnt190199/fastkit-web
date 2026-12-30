import { useMemo, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { CopyButton } from '@/ui/CopyButton';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { Icon } from '@/ui/Icon';
import { fmt } from '@/i18n';
import { downloadBlob } from '@/lib/download';
import { Note, Seg } from '@/lib/calc-kit/ui';
import { useStored } from '@/lib/calc-kit/storage';
import { BarcodeError, encode, layout, layoutToSvg, type Encoded, type Layout, type Symbology } from './logic';

const T = {
  vi: {
    type: 'Loại mã vạch',
    data: 'Dữ liệu cần mã hoá',
    hints: {
      ean13: 'Nhập 12 chữ số để tự tính số kiểm tra, hoặc đủ 13 số để kiểm tra lại. Mã sản phẩm Việt Nam thường bắt đầu bằng 893.',
      ean8: 'Nhập 7 chữ số (tự tính số kiểm tra) hoặc đủ 8 số.',
      upca: 'Nhập 11 chữ số (tự tính số kiểm tra) hoặc đủ 12 số.',
      code128: 'Chữ, số và ký hiệu ASCII (không dấu tiếng Việt). Dãy số dài được tự nén bằng bộ C.',
      code39: 'Chữ in hoa A–Z, số 0–9 và các ký tự - . khoảng trắng $ / + %. Chữ thường tự chuyển thành chữ hoa.',
    },
    moduleWidth: 'Độ rộng vạch mảnh nhất (px)',
    height: 'Chiều cao vạch (px)',
    showText: 'Hiện dòng chữ dưới mã vạch',
    c39check: 'Thêm ký tự kiểm tra mod 43',
    preview: 'Xem trước',
    value: 'Giá trị mã hoá',
    svg: 'Tải SVG',
    png: 'Tải PNG',
    size: 'Kích thước ảnh: {w} × {h} px',
    copy: 'Sao chép giá trị',
    errors: {
      empty: 'Hãy nhập dữ liệu cần mã hoá.',
      digitsOnly: 'Loại mã này chỉ nhận chữ số 0–9.',
      length: 'Cần {a} chữ số (tự tính số kiểm tra) hoặc {b} chữ số.',
      checkDigit: 'Số kiểm tra cuối cùng sai: là {got} nhưng phải là {expected}. Hãy kiểm tra lại mã.',
      charset: 'Ký tự “{c}” không dùng được với loại mã này.',
    },
    labelSvg: 'Mã vạch {type}: {v}',
    gs1:
      'Mã vạch tạo ở đây đúng chuẩn ký hiệu, nhưng mã số sản phẩm EAN/UPC dùng trên hàng bán lẻ phải do tổ chức GS1 cấp cho doanh nghiệp. Hãy in thử và quét kiểm tra trước khi in số lượng lớn.',
    privacy: 'Mã vạch được tạo ngay trên trình duyệt, dữ liệu không gửi đi đâu.',
    file: 'ma-vach',
    pngFail: 'Trình duyệt không tạo được ảnh PNG.',
  },
  en: {
    type: 'Barcode type',
    data: 'Data to encode',
    hints: {
      ean13: 'Enter 12 digits to calculate the check digit, or all 13 to verify it.',
      ean8: 'Enter 7 digits (check digit added) or all 8.',
      upca: 'Enter 11 digits (check digit added) or all 12.',
      code128: 'Letters, digits and ASCII symbols. Long digit runs are packed automatically with code set C.',
      code39: 'Uppercase A–Z, digits 0–9 and - . space $ / + %. Lowercase letters are converted to uppercase.',
    },
    moduleWidth: 'Narrowest bar width (px)',
    height: 'Bar height (px)',
    showText: 'Show human-readable text',
    c39check: 'Add mod 43 check character',
    preview: 'Preview',
    value: 'Encoded value',
    svg: 'Download SVG',
    png: 'Download PNG',
    size: 'Image size: {w} × {h} px',
    copy: 'Copy value',
    errors: {
      empty: 'Please enter the data to encode.',
      digitsOnly: 'This barcode type only accepts digits 0–9.',
      length: 'Enter {a} digits (check digit added) or {b} digits.',
      checkDigit: 'Wrong check digit: it is {got} but should be {expected}. Please check the number.',
      charset: 'The character “{c}” cannot be used with this barcode type.',
    },
    labelSvg: '{type} barcode: {v}',
    gs1:
      'The barcode follows the symbology standard, but EAN/UPC product numbers used on retail goods must be assigned to your company by GS1. Print a test and scan it before printing in bulk.',
    privacy: 'Barcodes are generated in your browser; nothing is uploaded.',
    file: 'barcode',
    pngFail: 'Your browser could not create the PNG image.',
  },
} as const;

const TYPES: { value: Symbology; label: string }[] = [
  { value: 'ean13', label: 'EAN-13' },
  { value: 'ean8', label: 'EAN-8' },
  { value: 'upca', label: 'UPC-A' },
  { value: 'code128', label: 'Code 128' },
  { value: 'code39', label: 'Code 39' },
];
const SAMPLE: Record<Symbology, string> = {
  ean13: '893460200001',
  ean8: '9638507',
  upca: '03600029145',
  code128: 'FASTKIT-2026',
  code39: 'FASTKIT 39',
};
const PAD = 10;

interface Opts {
  type: Symbology;
  moduleWidth: number;
  height: number;
  showText: boolean;
  c39check: boolean;
}
const DEFAULTS: Opts = { type: 'ean13', moduleWidth: 2, height: 80, showText: true, c39check: false };

function sanitizeOpts(raw: unknown, d: Opts): Opts {
  const v = (raw && typeof raw === 'object' ? raw : {}) as Partial<Opts>;
  const int = (x: unknown, lo: number, hi: number, fb: number) =>
    typeof x === 'number' && Number.isFinite(x) ? Math.min(hi, Math.max(lo, Math.round(x))) : fb;
  return {
    type: TYPES.some((t) => t.value === v.type) ? (v.type as Symbology) : d.type,
    moduleWidth: int(v.moduleWidth, 1, 6, d.moduleWidth),
    height: int(v.height, 20, 300, d.height),
    showText: typeof v.showText === 'boolean' ? v.showText : d.showText,
    c39check: v.c39check === true,
  };
}

function drawPng(l: Layout): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(l.width);
  canvas.height = Math.ceil(l.height + PAD * 2);
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.resolve(null);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#000000';
  for (const r of l.rects) ctx.fillRect(r.x, r.y + PAD, r.w, r.h);
  ctx.font = `${l.fontSize}px ui-monospace, Menlo, Consolas, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  for (const t of l.texts) ctx.fillText(t.text, t.x, t.y + PAD);
  return new Promise((res) => canvas.toBlob(res, 'image/png'));
}

export default function Tool({ locale }: ToolProps) {
  const s = T[locale];
  const [opts, setOpts] = useStored<Opts>('barcode-generator:opts', DEFAULTS, sanitizeOpts);
  const [data, setData] = useState(SAMPLE[opts.type]);
  const [pngError, setPngError] = useState<string | null>(null);
  const set = <K extends keyof Opts>(k: K, v: Opts[K]) => setOpts((o) => ({ ...o, [k]: v }));

  const result = useMemo((): { enc: Encoded; l: Layout } | { error: string } => {
    try {
      const enc = encode(opts.type, data, { code39Check: opts.c39check });
      const fontSize = Math.max(10, Math.round(opts.moduleWidth * 7 + 2));
      const l = layout(enc, { moduleWidth: opts.moduleWidth, height: opts.height, showText: opts.showText, fontSize });
      return { enc, l };
    } catch (e) {
      if (e instanceof BarcodeError) {
        const msg = s.errors[e.code as keyof typeof s.errors];
        return { error: fmt(msg, e.detail) };
      }
      return { error: String((e as Error)?.message ?? e) };
    }
  }, [opts, data, s]);

  const typeLabel = TYPES.find((t) => t.value === opts.type)!.label;
  const fileBase = (v: string) => `${s.file}-${opts.type}-${v.replace(/[^A-Za-z0-9-]+/g, '_').slice(0, 40)}`;

  const downloadSvg = () => {
    if (!('l' in result)) return;
    downloadBlob(new Blob([layoutToSvg(result.l, PAD)], { type: 'image/svg+xml' }), `${fileBase(result.enc.value)}.svg`);
  };
  const downloadPng = async () => {
    if (!('l' in result)) return;
    setPngError(null);
    const blob = await drawPng(result.l);
    if (blob) downloadBlob(blob, `${fileBase(result.enc.value)}.png`);
    else setPngError(s.pngFail);
  };

  return (
    <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div class="space-y-4">
        <div>
          <p class="label">{s.type}</p>
          <Seg
            label={s.type}
            value={opts.type}
            options={TYPES}
            onChange={(t) => {
              if (data === SAMPLE[opts.type] || !data.trim()) setData(SAMPLE[t]);
              set('type', t);
            }}
          />
        </div>
        <div>
          <label class="label" for="bc-data">
            {s.data}
          </label>
          <input
            id="bc-data"
            class="field font-mono"
            type="text"
            autoComplete="off"
            spellcheck={false}
            maxLength={80}
            value={data}
            inputMode={['ean13', 'ean8', 'upca'].includes(opts.type) ? 'numeric' : 'text'}
            aria-describedby="bc-data-hint"
            onInput={(e) => setData(e.currentTarget.value)}
          />
          <p id="bc-data-hint" class="hint mt-1">
            {s.hints[opts.type]}
          </p>
        </div>
        <div class="grid gap-3 sm:grid-cols-2">
          <div>
            <label class="label" for="bc-mw">
              {s.moduleWidth}: {opts.moduleWidth}
            </label>
            <input
              id="bc-mw"
              type="range"
              min={1}
              max={6}
              value={opts.moduleWidth}
              class="accent-primary h-11 w-full cursor-pointer"
              onInput={(e) => set('moduleWidth', Number(e.currentTarget.value))}
            />
          </div>
          <div>
            <label class="label" for="bc-h">
              {s.height}: {opts.height}
            </label>
            <input
              id="bc-h"
              type="range"
              min={20}
              max={300}
              step={5}
              value={opts.height}
              class="accent-primary h-11 w-full cursor-pointer"
              onInput={(e) => set('height', Number(e.currentTarget.value))}
            />
          </div>
        </div>
        <div class="flex flex-col">
          <label class="check">
            <input type="checkbox" checked={opts.showText} onChange={(e) => set('showText', e.currentTarget.checked)} />
            {s.showText}
          </label>
          {opts.type === 'code39' && (
            <label class="check">
              <input type="checkbox" checked={opts.c39check} onChange={(e) => set('c39check', e.currentTarget.checked)} />
              {s.c39check}
            </label>
          )}
        </div>
        {(opts.type === 'ean13' || opts.type === 'upca' || opts.type === 'ean8') && <Note>{s.gs1}</Note>}
      </div>

      <section class="card space-y-4 p-4" aria-label={s.preview}>
        <h2 class="text-lg font-semibold">{s.preview}</h2>
        {'error' in result ? (
          <ErrorMessage messages={result.error} />
        ) : (
          <>
            <div class="overflow-x-auto rounded-lg bg-white p-2">
              <svg
                viewBox={`0 0 ${result.l.width} ${result.l.height + PAD * 2}`}
                width={result.l.width}
                height={result.l.height + PAD * 2}
                class="mx-auto block h-auto max-w-full"
                shape-rendering="crispEdges"
                role="img"
                aria-label={fmt(s.labelSvg, { type: typeLabel, v: result.enc.value })}
              >
                <rect width={result.l.width} height={result.l.height + PAD * 2} fill="#ffffff" />
                <g fill="#000000" transform={`translate(0 ${PAD})`}>
                  {result.l.rects.map((r, i) => (
                    <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} />
                  ))}
                  {result.l.texts.map((t, i) => (
                    <text
                      key={`t${i}`}
                      x={t.x}
                      y={t.y}
                      font-family="ui-monospace, Menlo, Consolas, monospace"
                      font-size={result.l.fontSize}
                      text-anchor="middle"
                    >
                      {t.text}
                    </text>
                  ))}
                </g>
              </svg>
            </div>
            <p class="text-sm">
              {s.value}: <code class="font-mono break-all">{result.enc.value}</code>
            </p>
            <p class="hint">
              {fmt(s.size, { w: Math.ceil(result.l.width), h: Math.ceil(result.l.height + PAD * 2) })}
            </p>
            <div class="flex flex-wrap gap-2">
              <button type="button" class="btn-primary" onClick={downloadPng}>
                <Icon name="download" />
                {s.png}
              </button>
              <button type="button" class="btn-secondary" onClick={downloadSvg}>
                <Icon name="download" />
                {s.svg}
              </button>
              <CopyButton text={result.enc.value} locale={locale} class="btn-ghost" label={s.copy} />
            </div>
            <ErrorMessage messages={pngError} />
          </>
        )}
        <p class="hint flex items-start gap-1.5">
          <Icon name="shield" size={16} class="mt-1 shrink-0" />
          {s.privacy}
        </p>
      </section>
    </div>
  );
}
