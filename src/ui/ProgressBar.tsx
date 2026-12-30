import { useEffect, useRef } from 'preact/hooks';

interface Props {
  /** 0..1; undefined → chạy vô định (không biết tiến độ). */
  value?: number;
  label: string;
}

/** Thanh tiến trình truy cập được (role=progressbar). Độ rộng gán qua CSSOM (CSP không chặn). */
export function ProgressBar({ value, label }: Props) {
  const bar = useRef<HTMLSpanElement>(null);
  const pct = value == null ? undefined : Math.max(0, Math.min(100, Math.round(value * 100)));
  useEffect(() => {
    if (bar.current) bar.current.style.width = pct == null ? '' : `${pct}%`;
  }, [pct]);
  return (
    <div class="space-y-1.5">
      <div class="text-muted flex justify-between text-sm">
        <span>{label}</span>
        {pct != null && <span aria-hidden="true">{pct}%</span>}
      </div>
      <div
        class="progress"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        data-indeterminate={pct == null ? '' : undefined}
      >
        <span ref={bar} />
      </div>
    </div>
  );
}
