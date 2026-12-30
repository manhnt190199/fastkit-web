import { Icon } from './Icon';

/** Hiển thị lỗi dễ hiểu. role="alert" → trình đọc màn hình đọc ngay khi xuất hiện. */
export function ErrorMessage({ messages }: { messages: string | string[] | null | undefined }) {
  const list = (Array.isArray(messages) ? messages : messages ? [messages] : []).filter(Boolean);
  if (!list.length) return null;
  return (
    <div class="alert-error" role="alert">
      <Icon name="alert" class="mt-0.5 shrink-0" />
      <div class="min-w-0">
        {list.length === 1 ? (
          <p class="break-words">{list[0]}</p>
        ) : (
          <ul class="list-disc space-y-1 pl-4">
            {list.map((m, i) => (
              <li key={i} class="break-words">
                {m}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
