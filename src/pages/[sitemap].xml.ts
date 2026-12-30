/**
 * sitemap.xml: CHỈ sinh khi SITE_ENV=production (staging không có sitemap — không gửi cho Google).
 * Có hreflang alternates (vi, en, x-default → vi) cho trang có đủ 2 ngôn ngữ; lastmod lấy từ registry.
 */
import type { APIRoute, GetStaticPaths } from 'astro';
import { IS_PRODUCTION, BUILD_DATE, absoluteUrl } from '@/config/site';
import { STATIC_PATHS } from '@/config/static-pages';
import { getCollection } from 'astro:content';
import { GUIDES_PATH, guidePath, guideSlug } from '@/lib/guides';
import { DONATE_PATH } from '@/config/donate';
import { CATEGORIES, TOOLS, categoriesFor, categoryPath, toolPath, type Locale } from '@/tools/registry';

export const getStaticPaths: GetStaticPaths = () => (IS_PRODUCTION ? [{ params: { sitemap: 'sitemap' } }] : []);

interface Url {
  loc: string;
  lastmod: string;
  alts?: Partial<Record<Locale, string>>;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const GET: APIRoute = async () => {
  const urls: Url[] = [];
  const latest = TOOLS.map((t) => t.updated).sort().at(-1) ?? BUILD_DATE;
  const both = (alts: Record<Locale, string>, lastmod: string) => {
    urls.push({ loc: alts.vi, lastmod, alts });
    urls.push({ loc: alts.en, lastmod, alts });
  };
  both({ vi: '/', en: '/en' }, latest);
  for (const c of CATEGORIES) {
    const lm = TOOLS.filter((t) => t.category === c.id).map((t) => t.updated).sort().at(-1) ?? latest;
    if (categoriesFor('en').includes(c)) both({ vi: categoryPath(c, 'vi'), en: categoryPath(c, 'en') }, lm);
    else urls.push({ loc: categoryPath(c, 'vi'), lastmod: lm });
  }
  for (const tool of TOOLS) {
    const vi = toolPath(tool, 'vi')!;
    const en = toolPath(tool, 'en');
    if (en) both({ vi, en }, tool.updated);
    else urls.push({ loc: vi, lastmod: tool.updated });
    for (const v of tool.variants ?? []) {
      if (v.slug.en) both({ vi: `/${v.slug.vi}`, en: `/en/${v.slug.en}` }, tool.updated);
      else urls.push({ loc: `/${v.slug.vi}`, lastmod: tool.updated });
    }
  }
  for (const p of Object.values(STATIC_PATHS)) both(p, BUILD_DATE);
  urls.push({ loc: DONATE_PATH, lastmod: BUILD_DATE });
  const guides = await getCollection('guides', (g) => g.id.startsWith('vi/'));
  if (guides.length) {
    urls.push({ loc: GUIDES_PATH, lastmod: guides.map((g) => g.data.updated).sort().at(-1)! });
    for (const g of guides) urls.push({ loc: guidePath(guideSlug(g.id)), lastmod: g.data.updated });
  }

  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls.map((u) => {
      const alts = u.alts
        ? [
            `<xhtml:link rel="alternate" hreflang="vi" href="${esc(absoluteUrl(u.alts.vi!))}"/>`,
            `<xhtml:link rel="alternate" hreflang="en" href="${esc(absoluteUrl(u.alts.en!))}"/>`,
            `<xhtml:link rel="alternate" hreflang="x-default" href="${esc(absoluteUrl(u.alts.vi!))}"/>`,
          ].join('')
        : '';
      return `<url><loc>${esc(absoluteUrl(u.loc))}</loc><lastmod>${u.lastmod}</lastmod>${alts}</url>`;
    }),
    '</urlset>',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
