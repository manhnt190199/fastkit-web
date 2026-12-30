import { useMemo, useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { CopyButton } from '@/ui/CopyButton';
import { Icon } from '@/ui/Icon';
import { t } from '@/i18n';
import { downloadText } from '@/lib/download';
import { detectEncoding, legacyToUnicode, type LegacyEncoding } from '@/lib/vn/legacy-encodings';

/** Công cụ chỉ có bản tiếng Việt. */
const S = {
  input: 'Văn bản bị lỗi font',
  placeholder: 'Dán văn bản dạng “Céng hoµ x· héi chñ nghÜa ViÖt Nam” hoặc “Coäng hoøa xaõ hoäi…” vào đây',
  encoding: 'Bảng mã nguồn',
  auto: 'Tự nhận dạng',
  tcvn3: 'TCVN3 (ABC) – font .VnTime, .VnArial…',
  tcvn3h: 'TCVN3 chữ hoa – font .VnTimeH, .VnArialH…',
  vni: 'VNI Windows – font VNI-Times, VNI-Helve…',
  output: 'Kết quả Unicode',
  downloadTxt: 'Tải .txt',
  detected: 'Nhận dạng: {enc}',
  unsure: 'Nhận dạng: {enc} (chưa chắc chắn — nếu kết quả vẫn lỗi, hãy chọn bảng mã khác)',
  unicode: 'Văn bản có vẻ đã là Unicode — không cần chuyển. Kết quả giữ nguyên.',
  ascii: 'Văn bản chỉ có chữ không dấu — không cần chuyển.',
  docHint:
    'Tệp .doc cũ: mở bằng Word (hoặc LibreOffice), bấm Ctrl A rồi Ctrl C để chép nội dung, dán vào ô trên. Sau khi chuyển, dán lại vào Word và đổi font sang Times New Roman, Arial…',
  file: 'unicode.txt',
};

const NAMES: Record<LegacyEncoding, string> = { tcvn3: 'TCVN3 (ABC)', tcvn3h: 'TCVN3 chữ hoa (.VnTimeH)', vni: 'VNI Windows' };

export default function Tool({ locale }: ToolProps) {
  const ui = t(locale).ui;
  const [text, setText] = useState('');
  const [choice, setChoice] = useState<'auto' | LegacyEncoding>('auto');

  const detection = useMemo(() => (text ? detectEncoding(text) : null), [text]);
  const { out, status } = useMemo(() => {
    if (!text) return { out: '', status: '' };
    if (choice !== 'auto') return { out: legacyToUnicode(text, choice), status: '' };
    if (!detection || detection.kind === 'ascii') return { out: text, status: S.ascii };
    if (detection.kind === 'unicode') return { out: text, status: S.unicode };
    return {
      out: legacyToUnicode(text, detection.encoding),
      status: (detection.confident ? S.detected : S.unsure).replace('{enc}', NAMES[detection.encoding]),
    };
  }, [text, choice, detection]);

  return (
    <div class="space-y-4">
      <div>
        <label class="label" for="lu-in">
          {S.input}
        </label>
        <textarea
          id="lu-in"
          class="field"
          rows={7}
          value={text}
          placeholder={S.placeholder}
          spellcheck={false}
          aria-describedby="lu-doc"
          onInput={(e) => setText(e.currentTarget.value)}
        />
        <p id="lu-doc" class="hint mt-1">
          {S.docHint}
        </p>
      </div>

      <div>
        <label class="label" for="lu-enc">
          {S.encoding}
        </label>
        <select
          id="lu-enc"
          class="field sm:max-w-md"
          value={choice}
          onChange={(e) => setChoice(e.currentTarget.value as typeof choice)}
        >
          <option value="auto">{S.auto}</option>
          <option value="tcvn3">{S.tcvn3}</option>
          <option value="tcvn3h">{S.tcvn3h}</option>
          <option value="vni">{S.vni}</option>
        </select>
      </div>

      <div>
        <label class="label" for="lu-out">
          {S.output}
        </label>
        <textarea id="lu-out" class="field" rows={7} value={out} readOnly spellcheck={false} />
        <p class="hint mt-1" aria-live="polite">
          {status}
        </p>
      </div>

      <div class="flex flex-wrap gap-2">
        <CopyButton text={out} locale={locale} class="btn-primary" />
        <button type="button" class="btn-secondary" disabled={!out} onClick={() => downloadText(out, S.file)}>
          <Icon name="download" />
          {S.downloadTxt}
        </button>
        <button type="button" class="btn-ghost" disabled={!text} onClick={() => setText('')}>
          <Icon name="trash" />
          {ui.clear}
        </button>
      </div>
    </div>
  );
}
