/**
 * Ghi file Word (.docx, WordprocessingML) tối thiểu: đoạn văn (kiểu chữ, cỡ chữ, căn lề, thụt lề, giãn dòng,
 * Heading 1–3), ảnh nằm trong dòng (inline) và ngắt trang. Hàm thuần — test được trong Node.
 *
 * Lưu ý: Word kiểm tra THỨ TỰ phần tử con theo schema (pPr, rPr, sectPr…) — sai thứ tự sẽ bị báo
 * "nội dung không đọc được", nên các hàm dưới đây ghi đúng thứ tự của ECMA-376.
 */
import { MIME, CONTENT_TYPE, NS, REL_TYPE } from './ns';
import { corePropsXml, relsXml, zipPackage, type Part, type Rel } from './package';
import { esc, int, XML_DECL } from './xml';

/** 1 point = 20 twip; 1 twip = 635 EMU. */
export const TWIP_PER_PT = 20;
export const EMU_PER_TWIP = 635;
export const EMU_PER_PT = 12_700;

export interface DocxRun {
  text: string;
  bold?: boolean;
  italic?: boolean;
  /** Cỡ chữ theo nửa point (w:sz): 24 = 12pt. */
  sizeHalfPt?: number;
  /** Tên font (Times New Roman, Arial…). Bỏ trống → font mặc định của tài liệu. */
  font?: string;
}

export type DocxAlign = 'left' | 'center' | 'right' | 'both';
export type DocxHeading = 'Heading1' | 'Heading2' | 'Heading3';

export interface DocxParagraph {
  kind: 'p';
  runs: DocxRun[];
  style?: DocxHeading;
  align?: DocxAlign;
  /** Thụt lề trái (twip). */
  indentTwips?: number;
  /** Thụt dòng đầu: dương = thụt vào, âm = treo (hanging). */
  firstLineTwips?: number;
  spaceBeforeTwips?: number;
  spaceAfterTwips?: number;
  /** Giãn dòng kiểu "auto": 240 = đơn, 360 = 1,5 dòng. */
  lineAuto?: number;
  /** Điểm dừng tab trái (twip, tính từ lề trái). */
  tabsTwips?: number[];
  pageBreakBefore?: boolean;
}

export interface DocxImage {
  kind: 'image';
  data: Uint8Array;
  ext: 'jpeg' | 'png';
  widthEmu: number;
  heightEmu: number;
  /** Mô tả ảnh (alt text). */
  name?: string;
  align?: DocxAlign;
  pageBreakBefore?: boolean;
}

export type DocxBlock = DocxParagraph | DocxImage;

export interface DocxPage {
  widthTwips: number;
  heightTwips: number;
  marginTwips: { top: number; right: number; bottom: number; left: number };
}

export interface DocxOptions {
  blocks: readonly DocxBlock[];
  page: DocxPage;
  /** Font mặc định của tài liệu. */
  font?: string;
  /** Cỡ chữ mặc định (nửa point). */
  sizeHalfPt?: number;
  /** Mã ngôn ngữ cho kiểm tra chính tả (VD "vi-VN"). */
  lang?: string;
  title?: string;
  created?: Date;
}

/** Giới hạn khổ trang của Word: 0,1 inch … 22 inch. */
const PAGE_MIN_TWIPS = 144;
const PAGE_MAX_TWIPS = 31_680;

/** Kẹp kích thước trang vào giới hạn Word. */
export function clampPageTwips(n: number): number {
  return int(n, PAGE_MIN_TWIPS, PAGE_MAX_TWIPS);
}

/** Văn bản một run: \t → w:tab, \n → w:br, phần còn lại trong w:t (giữ khoảng trắng). */
function runContent(text: string): string {
  const out: string[] = [];
  for (const part of text.split(/(\t|\r\n|\n|\r)/)) {
    if (!part) continue;
    if (part === '\t') out.push('<w:tab/>');
    else if (part === '\n' || part === '\r' || part === '\r\n') out.push('<w:br/>');
    else out.push(`<w:t xml:space="preserve">${esc(part)}</w:t>`);
  }
  return out.join('');
}

function runXml(r: DocxRun): string {
  const pr: string[] = [];
  // Thứ tự trong CT_RPr: rFonts, b, bCs, i, iCs, …, sz, szCs
  if (r.font) {
    const f = esc(r.font);
    pr.push(`<w:rFonts w:ascii="${f}" w:hAnsi="${f}" w:cs="${f}"/>`);
  }
  if (r.bold) pr.push('<w:b/><w:bCs/>');
  if (r.italic) pr.push('<w:i/><w:iCs/>');
  if (r.sizeHalfPt) {
    const sz = int(r.sizeHalfPt, 2, 3276);
    pr.push(`<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/>`);
  }
  const content = runContent(r.text);
  if (!content) return '';
  return `<w:r>${pr.length ? `<w:rPr>${pr.join('')}</w:rPr>` : ''}${content}</w:r>`;
}

/** pPr theo đúng thứ tự CT_PPr: pStyle, keepNext, keepLines, pageBreakBefore, …, tabs, …, spacing, ind, …, jc. */
function pPrXml(p: Omit<DocxParagraph, 'kind' | 'runs'>): string {
  const pr: string[] = [];
  if (p.style) pr.push(`<w:pStyle w:val="${p.style}"/>`);
  if (p.pageBreakBefore) pr.push('<w:pageBreakBefore/>');
  const tabs = [...new Set((p.tabsTwips ?? []).map((t) => int(t, 1, 31_680)))].sort((a, b) => a - b);
  if (tabs.length)
    pr.push(`<w:tabs>${tabs.map((t) => `<w:tab w:val="left" w:pos="${t}"/>`).join('')}</w:tabs>`);
  const sp: string[] = [];
  if (p.spaceBeforeTwips != null) sp.push(`w:before="${int(p.spaceBeforeTwips, 0, 31_680)}"`);
  if (p.spaceAfterTwips != null) sp.push(`w:after="${int(p.spaceAfterTwips, 0, 31_680)}"`);
  if (p.lineAuto != null) sp.push(`w:line="${int(p.lineAuto, 120, 1440)}" w:lineRule="auto"`);
  if (sp.length) pr.push(`<w:spacing ${sp.join(' ')}/>`);
  const ind: string[] = [];
  if (p.indentTwips) ind.push(`w:left="${int(p.indentTwips, 0, 31_680)}"`);
  if (p.firstLineTwips) {
    ind.push(
      p.firstLineTwips > 0
        ? `w:firstLine="${int(p.firstLineTwips, 0, 31_680)}"`
        : `w:hanging="${int(-p.firstLineTwips, 0, 31_680)}"`,
    );
  }
  if (ind.length) pr.push(`<w:ind ${ind.join(' ')}/>`);
  if (p.align && p.align !== 'left') pr.push(`<w:jc w:val="${p.align}"/>`);
  return pr.length ? `<w:pPr>${pr.join('')}</w:pPr>` : '';
}

function paragraphXml(p: DocxParagraph): string {
  return `<w:p>${pPrXml(p)}${p.runs.map(runXml).join('')}</w:p>`;
}

function imageXml(img: DocxImage, rId: string, id: number): string {
  const cx = int(img.widthEmu, 1, 2e10);
  const cy = int(img.heightEmu, 1, 2e10);
  const name = esc(img.name ?? `Image ${id}`);
  return (
    `<w:p>${pPrXml({ pageBreakBefore: img.pageBreakBefore, spaceBeforeTwips: 0, spaceAfterTwips: 0, align: img.align })}<w:r><w:drawing>` +
    `<wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/>` +
    `<wp:docPr id="${id}" name="${name}"/>` +
    `<wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>` +
    `<a:graphic><a:graphicData uri="${NS.pic}"><pic:pic>` +
    `<pic:nvPicPr><pic:cNvPr id="${id}" name="${name}"/><pic:cNvPicPr/></pic:nvPicPr>` +
    `<pic:blipFill><a:blip r:embed="${rId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
    `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>` +
    `</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`
  );
}

function sectPrXml(page: DocxPage): string {
  const w = clampPageTwips(page.widthTwips);
  const h = clampPageTwips(page.heightTwips);
  const m = page.marginTwips;
  // Lề không được "ăn" hết trang: tổng lề ≤ 80% kích thước trang
  const fit = (a: number, b: number, total: number): [number, number] => {
    const aa = int(a, 0, 31_680);
    const bb = int(b, 0, 31_680);
    const k = aa + bb > total * 0.8 ? (total * 0.8) / (aa + bb) : 1;
    return [int(aa * k), int(bb * k)];
  };
  const [left, right] = fit(m.left, m.right, w);
  const [top, bottom] = fit(m.top, m.bottom, h);
  return (
    `<w:sectPr><w:pgSz w:w="${w}" w:h="${h}"${w > h ? ' w:orient="landscape"' : ''}/>` +
    `<w:pgMar w:top="${top}" w:right="${right}" w:bottom="${bottom}" w:left="${left}" w:header="0" w:footer="0" w:gutter="0"/>` +
    `<w:cols w:space="720"/></w:sectPr>`
  );
}

/** Kích thước vùng soạn thảo (twip) sau khi trừ lề — dùng để đặt ảnh vừa khít. */
export function contentBoxTwips(page: DocxPage): { width: number; height: number } {
  const m = page.marginTwips;
  return {
    width: Math.max(PAGE_MIN_TWIPS, clampPageTwips(page.widthTwips) - m.left - m.right),
    height: Math.max(PAGE_MIN_TWIPS, clampPageTwips(page.heightTwips) - m.top - m.bottom),
  };
}

export function stylesXml(font: string, sizeHalfPt: number, lang: string): string {
  const f = esc(font);
  const sz = int(sizeHalfPt, 2, 3276);
  const heading = (n: 1 | 2 | 3, size: number) =>
    `<w:style w:type="paragraph" w:styleId="Heading${n}"><w:name w:val="heading ${n}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/>` +
    `<w:uiPriority w:val="9"/><w:qFormat/><w:pPr><w:keepNext/><w:keepLines/><w:spacing w:before="240" w:after="120"/><w:outlineLvl w:val="${n - 1}"/></w:pPr>` +
    `<w:rPr><w:b/><w:bCs/><w:sz w:val="${size}"/><w:szCs w:val="${size}"/></w:rPr></w:style>`;
  return (
    `${XML_DECL}<w:styles xmlns:w="${NS.w}">` +
    `<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${f}" w:eastAsia="${f}" w:hAnsi="${f}" w:cs="${f}"/>` +
    `<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/><w:lang w:val="${esc(lang)}"/></w:rPr></w:rPrDefault>` +
    `<w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>` +
    `<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>` +
    heading(1, 32) +
    heading(2, 28) +
    heading(3, 24) +
    `<w:style w:type="character" w:default="1" w:styleId="DefaultParagraphFont"><w:name w:val="Default Paragraph Font"/><w:uiPriority w:val="1"/><w:semiHidden/><w:unhideWhenUsed/></w:style>` +
    `</w:styles>`
  );
}

/** Tạo file .docx (bytes). */
export function buildDocx(opts: DocxOptions): Uint8Array {
  const parts: Part[] = [];
  const docRels: Rel[] = [{ id: 'rId1', type: REL_TYPE.styles, target: 'styles.xml' }];
  const body: string[] = [];
  let imgNo = 0;
  for (const b of opts.blocks) {
    if (b.kind === 'p') {
      body.push(paragraphXml(b));
      continue;
    }
    imgNo++;
    const rId = `rIdImg${imgNo}`;
    const file = `image${imgNo}.${b.ext}`;
    docRels.push({ id: rId, type: REL_TYPE.image, target: `media/${file}` });
    parts.push({ path: `word/media/${file}`, data: b.data });
    body.push(imageXml(b, rId, imgNo));
  }
  // Tài liệu rỗng vẫn cần ít nhất một đoạn
  if (!body.length) body.push('<w:p/>');

  const document =
    `${XML_DECL}<w:document xmlns:w="${NS.w}" xmlns:r="${NS.r}" xmlns:wp="${NS.wp}" xmlns:a="${NS.a}" xmlns:pic="${NS.pic}">` +
    `<w:body>${body.join('')}${sectPrXml(opts.page)}</w:body></w:document>`;

  parts.unshift(
    {
      path: '_rels/.rels',
      data: relsXml([
        { id: 'rId1', type: REL_TYPE.officeDocument, target: 'word/document.xml' },
        { id: 'rId2', type: REL_TYPE.coreProps, target: 'docProps/core.xml' },
      ]),
    },
    { path: 'word/document.xml', data: document, contentType: CONTENT_TYPE.docxDocument },
    {
      path: 'word/styles.xml',
      data: stylesXml(opts.font ?? 'Times New Roman', opts.sizeHalfPt ?? 24, opts.lang ?? 'vi-VN'),
      contentType: CONTENT_TYPE.docxStyles,
    },
    { path: 'word/_rels/document.xml.rels', data: relsXml(docRels) },
    {
      path: 'docProps/core.xml',
      data: corePropsXml({ title: opts.title, created: opts.created }),
      contentType: CONTENT_TYPE.coreProps,
    },
  );
  return zipPackage(parts);
}

export const DOCX_MIME = MIME.docx;
