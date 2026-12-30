import { getCollection, type CollectionEntry } from 'astro:content';
import { guideSlug } from './guides';

export type Guide = CollectionEntry<'guides'>;

/** Mọi bài (tiếng Việt), mới nhất trước; cùng ngày thì theo tiêu đề. */
export async function allGuides(): Promise<Guide[]> {
  const list = await getCollection('guides', (g) => g.id.startsWith('vi/'));
  return list.sort((a, b) => b.data.published.localeCompare(a.data.published) || a.data.h1.localeCompare(b.data.h1, 'vi'));
}

/** Bài có nhắc tới công cụ `toolId` (công cụ chính trước). */
export async function guidesForTool(toolId: string): Promise<Guide[]> {
  const list = (await allGuides()).filter((g) => g.data.tools.includes(toolId));
  return list.sort((a, b) => a.data.tools.indexOf(toolId) - b.data.tools.indexOf(toolId));
}

export { guideSlug };
