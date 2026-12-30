import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Nội dung trang công cụ: src/content/tools/{vi,en}/<tool-id>.md
 * (biến thể: <tool-id>-<variant>.md, VD id-photo-3x4.md).
 * Schema kiểm tra giới hạn SEO ngay lúc build: title ≤ 60, description ≤ 155 ký tự.
 */
const tools = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/tools' }),
  schema: z.object({
    /** <title>: từ khoá chính + " | FastKit", ≤ 60 ký tự. */
    title: z.string().min(15).max(60),
    /** Meta description, ≤ 155 ký tự. */
    description: z.string().min(70).max(155),
    /** Thẻ H1 duy nhất của trang. */
    h1: z.string().min(3).max(80),
    /** Đoạn giới thiệu ngắn ngay dưới H1. */
    lead: z.string().min(20).max(300),
    /** Câu hỏi thường gặp (hiển thị + JSON-LD FAQPage). */
    faq: z
      .array(z.object({ q: z.string().min(5), a: z.string().min(10) }))
      .min(3)
      .max(8),
  }),
});

/** Trang tĩnh: giới thiệu, quyền riêng tư, điều khoản. src/content/pages/{vi,en}/<id>.md */
const pages = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/pages' }),
  schema: z.object({
    title: z.string().min(10).max(60),
    description: z.string().min(50).max(155),
    h1: z.string(),
    updated: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  }),
});

/**
 * Bài hướng dẫn (chỉ tiếng Việt): src/content/guides/vi/<slug>.md → /huong-dan/<slug>.
 * `tools`: id công cụ trong registry (công cụ đầu = công cụ chính, có nút "Mở công cụ").
 */
const guides = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/guides' }),
  schema: z.object({
    title: z.string().min(15).max(60),
    description: z.string().min(70).max(155),
    h1: z.string().min(10).max(100),
    lead: z.string().min(40).max(320),
    tools: z.array(z.string()).min(1).max(4),
    published: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    updated: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    faq: z
      .array(z.object({ q: z.string().min(5), a: z.string().min(10) }))
      .max(6)
      .default([]),
  }),
});

export const collections = { tools, pages, guides };
