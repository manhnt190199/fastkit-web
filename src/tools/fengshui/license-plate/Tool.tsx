import { useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { napAm } from '@/lib/fengshui/ganzhi';
import { analyzeDigits, divine, parsePlate } from '@/lib/fengshui/numbers';
import { BirthInput, initialBirth, resolveBirth } from '../shared/birth';
import { DigitAnalysisView, Disclaimer, DivinationView, InfoRow } from '../shared/reading';

type Scope = 'all' | 'number';

export default function Tool(_props: ToolProps) {
  const [text, setText] = useState('30A-123.45');
  const [scope, setScope] = useState<Scope>('all');
  const [birth, setBirth] = useState(() => initialBirth(''));
  const p = parsePlate(text);
  const b = resolveBirth(birth);
  const owner = b.ok ? napAm(b.lunarYear) : null;

  const plate = p.ok ? p.plate : null;
  const nutDigits = plate ? (scope === 'all' ? plate.allDigits : plate.number) : '';
  const analysis = plate ? analyzeDigits(nutDigits, owner?.element) : null;
  const d = plate ? divine(plate.number) : null;

  return (
    <div class="space-y-5">
      <div>
        <label class="label" for="lp-in">
          Biển số xe
        </label>
        <input
          id="lp-in"
          class="field max-w-xs font-mono text-lg uppercase"
          type="text"
          autoComplete="off"
          autoCapitalize="characters"
          spellcheck={false}
          maxLength={20}
          placeholder="VD 30A-123.45"
          value={text}
          aria-invalid={!p.ok && text.trim() !== '' ? 'true' : undefined}
          aria-describedby="lp-h"
          onInput={(e) => setText(e.currentTarget.value)}
        />
        <p id="lp-h" class="hint mt-1">
          Gõ tự do, có hoặc không có dấu: 30A-123.45, 29-B1 678.90, 51G12345, 30k1 12345.
        </p>
      </div>

      <BirthInput
        legend="Năm sinh chủ xe (để so ngũ hành với mệnh)"
        value={birth}
        onChange={setBirth}
        optional
      />

      <div aria-live="polite" class="space-y-4">
        {!p.ok && text.trim() !== '' && <ErrorMessage messages={p.error} />}
        {plate && d && analysis && (
          <>
            <section class="card p-4">
              <h2 class="font-mono text-2xl font-bold tracking-wide">{plate.display}</h2>
              <table class="mt-2 w-full text-sm">
                <tbody class="divide-line divide-y">
                  <InfoRow label={`Mã tỉnh ${plate.province}`}>
                    {plate.provinceInfo ? (
                      <>
                        <strong>{plate.provinceInfo.name}</strong>
                        {plate.provinceInfo.now && <span> – nay thuộc {plate.provinceInfo.now}</span>}
                      </>
                    ) : (
                      <span class="text-muted">Mã {plate.province} không có trong bảng mã tỉnh.</span>
                    )}
                  </InfoRow>
                  <InfoRow label="Seri">
                    <span class="font-mono">{plate.seri}</span>
                  </InfoRow>
                  <InfoRow label="Dãy số đăng ký">
                    <span class="font-mono">{plate.number}</span>{' '}
                    <span class="hint">({plate.number.length} số)</span>
                  </InfoRow>
                </tbody>
              </table>
              {plate.alternative && (
                <p class="hint mt-2">
                  Viết liền có thể hiểu là {plate.display} (ô tô) hoặc {plate.alternative} (xe máy biển cũ).
                  Nếu là xe máy, hãy gõ có dấu cách:{' '}
                  <span class="font-mono">{plate.alternative.replace('-', ' ')}</span>.
                </p>
              )}
              <p class="hint mt-2">Biển số giữ mã tỉnh cũ; từ 1/7/2025 cả nước còn 34 tỉnh/thành.</p>
            </section>

            <DivinationView d={d} label={`dãy số ${plate.number}`} />

            <div role="group" aria-label="Cách tính tổng nút" class="seg">
              <button type="button" aria-pressed={scope === 'all'} onClick={() => setScope('all')}>
                Nút toàn biển
              </button>
              <button type="button" aria-pressed={scope === 'number'} onClick={() => setScope('number')}>
                Chỉ tính dãy số cuối
              </button>
            </div>
            <DigitAnalysisView
              a={analysis}
              patternDigits={plate.number}
              ownerName={owner && b.ok ? `${owner.name} (tuổi ${b.pillar})` : null}
              nutLabel={
                scope === 'all'
                  ? `Cộng mọi chữ số trên biển (mã tỉnh, số trong seri, dãy số): ${[...nutDigits].join(' + ')} = ${analysis.nut.sum}.`
                  : `Chỉ cộng dãy số đăng ký: ${[...nutDigits].join(' + ')} = ${analysis.nut.sum}.`
              }
            />
          </>
        )}
      </div>

      <Disclaimer>
        Kết quả theo quan niệm dân gian, chỉ để tham khảo. Biển số được cấp ngẫu nhiên; lái xe cẩn thận và bảo
        dưỡng xe định kỳ mới là điều quyết định an toàn.
      </Disclaimer>
    </div>
  );
}
