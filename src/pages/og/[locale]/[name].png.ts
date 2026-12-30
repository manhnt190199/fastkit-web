/** Ảnh Open Graph riêng cho từng trang (sinh lúc build): trang chủ, danh mục, công cụ, biến thể. */
import type { APIRoute, GetStaticPaths } from 'astro';
import { getEntry } from 'astro:content';
import { renderOg, renderHomeOg, pngResponse } from '@/lib/og';
import { TOOLS, LOCALES, categoriesFor, type Locale } from '@/tools/registry';
import { t } from '@/i18n';

type Props = { title: string; subtitle: string; tone: string; icon: string; contentId?: string };

export const getStaticPaths: GetStaticPaths = () => {
  const out: { params: { locale: Locale; name: string }; props: Props }[] = [];
  for (const locale of LOCALES) {
    const d = t(locale);
    out.push({
      params: { locale, name: 'home' },
      props: { title: d.home.slogan, subtitle: d.home.ogSubtitle, tone: 'home', icon: 'grid' },
    });
    for (const c of categoriesFor(locale))
      out.push({
        params: { locale, name: `category-${c.id}` },
        props: {
          title: locale === 'vi' ? `Công cụ ${c.name.vi}` : `${c.name.en} tools`,
          subtitle: d.category.intro[c.id].split('. ')[0]!.replace(/\.$/, '') + '.',
          tone: c.id,
          icon: c.icon,
        },
      });
    for (const tool of TOOLS) {
      if (locale === 'en' && !tool.slug.en) continue;
      out.push({
        params: { locale, name: tool.id },
        props: {
          title: tool.name[locale],
          subtitle: tool.short[locale],
          tone: tool.category,
          icon: tool.icon,
          contentId: `${locale}/${tool.id}`,
        },
      });
      for (const v of tool.variants ?? [])
        if (locale === 'vi' || v.slug.en)
          out.push({
            params: { locale, name: `${tool.id}-${v.key}` },
            props: {
              title: '',
              subtitle: tool.short[locale],
              tone: tool.category,
              icon: tool.icon,
              contentId: `${locale}/${tool.id}-${v.key}`,
            },
          });
    }
  }
  return out;
};

export const GET: APIRoute = async ({ props, params }) => {
  const p = props as Props;
  if (params.name === 'home') return pngResponse(await renderHomeOg(p.title, p.subtitle));
  let title = p.title;
  if (p.contentId) {
    const entry = await getEntry('tools', p.contentId);
    if (entry) title = entry.data.h1;
  }
  const footer = t(params.locale as Locale).tool.privacyBadge;
  return pngResponse(await renderOg({ title, subtitle: p.subtitle, tone: p.tone, icon: p.icon, footer }));
};
