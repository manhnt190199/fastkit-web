import { useState } from 'preact/hooks';
import type { ToolProps } from '@/ui/types';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { napAm } from '@/lib/fengshui/ganzhi';
import { analyzeDigits, divine, parsePhone } from '@/lib/fengshui/numbers';
import { BirthInput, initialBirth, resolveBirth } from '../shared/birth';
import { DigitAnalysisView, Disclaimer, DivinationView, InfoRow } from '../shared/reading';

const fmtPhone = (n: string) => `${n.slice(0, 4)} ${n.slice(4, 7)} ${n.slice(7)}`;

export default function Tool(_props: ToolProps) {
  const [text, setText] = useState('0912 345 678');
  const [birth, setBirth] = useState(() => initialBirth(''));
  const p = parsePhone(text);
  const b = resolveBirth(birth);
  const owner = b.ok ? napAm(b.lunarYear) : null;

  const number = p.ok ? p.number : null;
  const d = number ? divine(number) : null;
  const a = number ? analyzeDigits(number, owner?.element) : null;

  return (
    <div class="space-y-5">
      <div>
        <label class="label" for="ph-in">
          Số điện thoại di động
        </label>
        <input
          id="ph-in"
          class="field max-w-xs font-mono text-lg"
          type="tel"
          inputMode="tel"
          autoComplete="off"
          maxLength={20}
          placeholder="VD 0912 345 678"
          value={text}
          aria-invalid={!p.ok && text.trim() !== '' ? 'true' : undefined}
          aria-describedby="ph-h"
          onInput={(e) => setText(e.currentTarget.value)}
        />
        <p id="ph-h" class="hint mt-1">
          10 chữ số bắt đầu bằng 0; có thể gõ +84, dấu cách, dấu chấm hoặc gạch ngang.
        </p>
      </div>

      <BirthInput
        legend="Năm sinh chủ thuê bao (để so ngũ hành với mệnh)"
        value={birth}
        onChange={setBirth}
        optional
      />

      <div aria-live="polite" class="space-y-4">
        {!p.ok && text.trim() !== '' && <ErrorMessage messages={p.error} />}
        {p.ok && d && a && (
          <>
            <section class="card p-4">
              <h2 class="font-mono text-2xl font-bold tracking-wide">{fmtPhone(p.number)}</h2>
              <table class="mt-2 w-full text-sm">
                <tbody class="divide-line divide-y">
                  <InfoRow label={`Đầu số ${p.number.slice(0, 3)}`}>
                    {p.carrier ? (
                      <strong>{p.carrier}</strong>
                    ) : (
                      <span class="text-muted">Không rõ nhà mạng (đầu số không có trong bảng).</span>
                    )}
                    <span class="hint block">
                      Theo đầu số gốc; số đã chuyển mạng giữ số có thể thuộc nhà mạng khác.
                    </span>
                  </InfoRow>
                </tbody>
              </table>
            </section>

            <DivinationView d={d} label={`số ${fmtPhone(p.number)}`} />

            <DigitAnalysisView
              a={a}
              patternDigits={p.number}
              ownerName={owner && b.ok ? `${owner.name} (tuổi ${b.pillar})` : null}
              nutLabel={`Cộng 10 chữ số: ${[...p.number].join(' + ')} = ${a.nut.sum}.`}
            />
          </>
        )}
      </div>

      <Disclaimer />
    </div>
  );
}
