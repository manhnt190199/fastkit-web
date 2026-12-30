import { ICONS } from '@/lib/icons';

interface Props {
  name: string;
  size?: number;
  class?: string;
  /** Có nhãn → role=img + aria-label; không → aria-hidden (icon trang trí). */
  label?: string;
  strokeWidth?: number;
}

export function Icon({ name, size = 20, class: cls, label, strokeWidth = 2 }: Props) {
  const paths = ICONS[name] ?? ICONS.file!;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width={strokeWidth}
      stroke-linecap="round"
      stroke-linejoin="round"
      class={cls}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true', focusable: 'false' })}
    >
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
