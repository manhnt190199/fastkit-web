/** Icon riêng cho thanh công cụ Sửa PDF (lưới 24×24, nét 2px — cùng kiểu với src/lib/icons.ts). */

const PATHS = {
  select: ['M5 3l6.5 17 2.4-7.1L21 10.5z', 'M14 14l5 5'],
  text: ['M5 7V4h14v3', 'M12 4v16', 'M9 20h6'],
  image: ['M3 5h18v14H3z', 'M3 16l5-5 4 4 3-3 6 6', 'M16.5 9a1.5 1.5 0 1 1-3 0a1.5 1.5 0 1 1 3 0'],
  rect: ['M4 6h16v12H4z'],
  line: ['M5 19L19 5'],
  arrow: ['M5 19L19 5', 'M10 5h9v9'],
  pen: ['M3 16c2.5-5 4.5-7 6.5-4s3 5 5.5 2 3.5-7 6-6'],
  highlight: ['M9.5 10.5L4 16v4h4l5.5-5.5', 'M9.5 10.5l6-6 4 4-6 6z', 'M14 20h7'],
  undo: ['M9 14L4 9l5-5', 'M4 9h10.5a5.5 5.5 0 0 1 0 11H11'],
  redo: ['M15 14l5-5-5-5', 'M20 9H9.5a5.5 5.5 0 0 0 0 11H13'],
  zoomIn: ['M18 11a7 7 0 1 1-14 0a7 7 0 1 1 14 0', 'M21 21l-4.3-4.3', 'M11 8v6', 'M8 11h6'],
  zoomOut: ['M18 11a7 7 0 1 1-14 0a7 7 0 1 1 14 0', 'M21 21l-4.3-4.3', 'M8 11h6'],
  fit: ['M3 12h18', 'M7 8l-4 4 4 4', 'M17 8l4 4-4 4'],
  clear: ['M6 3h12v18H6z', 'M9.5 10l5 5', 'M14.5 10l-5 5'],
  trash: ['M4 7h16', 'M10 11v6', 'M14 11v6', 'M5 7l1 13h12l1-13', 'M9 7V4h6v3'],
} as const;

export type EditIconName = keyof typeof PATHS;

export function EditIcon({ name, size = 20 }: { name: EditIconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width={2}
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
      class="shrink-0"
    >
      {PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
