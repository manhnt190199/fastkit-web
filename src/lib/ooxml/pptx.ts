/**
 * Ghi file PowerPoint (.pptx, PresentationML) tối thiểu: mỗi slide là MỘT ảnh phủ kín (full-bleed).
 * Gồm đủ các phần PowerPoint yêu cầu: presentation.xml, slideMaster, slideLayout (trống), theme,
 * presProps/viewProps/tableStyles. Hàm thuần — test được trong Node.
 */
import { CONTENT_TYPE, MIME, NS, REL_TYPE } from './ns';
import { corePropsXml, relsXml, zipPackage, type Part, type Rel } from './package';
import { esc, int, XML_DECL } from './xml';

export const EMU_PER_PT = 12_700;
/** Giới hạn kích thước slide của PowerPoint: 1 inch … 56 inch. */
export const SLIDE_MIN_EMU = 914_400;
export const SLIDE_MAX_EMU = 51_206_400;

export interface PptxSlide {
  data: Uint8Array;
  ext: 'jpeg' | 'png';
  /** Kích thước ảnh (pixel) — để giữ đúng tỉ lệ khi trang khác tỉ lệ slide. */
  widthPx: number;
  heightPx: number;
  /** Tên hình (VD "Trang 1"). */
  name?: string;
}

export interface PptxOptions {
  widthEmu: number;
  heightEmu: number;
  slides: readonly PptxSlide[];
  title?: string;
  created?: Date;
}

/**
 * Kích thước slide (EMU) từ kích thước trang (point), giữ tỉ lệ và kẹp vào giới hạn của PowerPoint.
 * Tỉ lệ quá dẹt (> 56:1) không thể giữ nguyên — khi đó cạnh ngắn bị kẹp lên mức tối thiểu.
 */
export function slideSizeEmu(widthPt: number, heightPt: number): { cx: number; cy: number } {
  let w = Math.max(1, Number.isFinite(widthPt) ? widthPt : 1) * EMU_PER_PT;
  let h = Math.max(1, Number.isFinite(heightPt) ? heightPt : 1) * EMU_PER_PT;
  const long = Math.max(w, h);
  if (long > SLIDE_MAX_EMU) {
    const k = SLIDE_MAX_EMU / long;
    w *= k;
    h *= k;
  }
  const short = Math.min(w, h);
  if (short < SLIDE_MIN_EMU) {
    const k = Math.min(SLIDE_MIN_EMU / short, SLIDE_MAX_EMU / Math.max(w, h));
    w *= k;
    h *= k;
  }
  return { cx: int(w, SLIDE_MIN_EMU, SLIDE_MAX_EMU), cy: int(h, SLIDE_MIN_EMU, SLIDE_MAX_EMU) };
}

/** Đặt ảnh (w×h) vừa khung (boxW×boxH), giữ tỉ lệ, căn giữa. Đơn vị kết quả = đơn vị của khung. */
export function fitRect(
  w: number,
  h: number,
  boxW: number,
  boxH: number,
): { x: number; y: number; cx: number; cy: number } {
  const iw = Math.max(1, w);
  const ih = Math.max(1, h);
  const k = Math.min(boxW / iw, boxH / ih);
  // Gần như cùng tỉ lệ (sai số làm tròn pixel) → phủ kín khung
  const cx = Math.abs(iw * k - boxW) <= boxW * 0.005 ? boxW : Math.round(iw * k);
  const cy = Math.abs(ih * k - boxH) <= boxH * 0.005 ? boxH : Math.round(ih * k);
  return { x: Math.round((boxW - cx) / 2), y: Math.round((boxH - cy) / 2), cx, cy };
}

const NSA = `xmlns:a="${NS.a}" xmlns:r="${NS.r}" xmlns:p="${NS.p}"`;

/** Cây hình rỗng (nhóm gốc) — dùng cho master/layout/slide. */
const GROUP_PROPS =
  '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>' +
  '<p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';

const CLR_MAP =
  'bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"';

function slideXml(s: PptxSlide, index: number, cx: number, cy: number): string {
  const r = fitRect(s.widthPx, s.heightPx, cx, cy);
  const name = esc(s.name ?? `Slide ${index}`);
  return (
    `${XML_DECL}<p:sld ${NSA}><p:cSld><p:spTree>${GROUP_PROPS}` +
    `<p:pic><p:nvPicPr><p:cNvPr id="2" name="${name}" descr="${name}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>` +
    `<p:blipFill><a:blip r:embed="rId2"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>` +
    `<p:spPr><a:xfrm><a:off x="${r.x}" y="${r.y}"/><a:ext cx="${r.cx}" cy="${r.cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>` +
    `</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`
  );
}

const MASTER =
  `${XML_DECL}<p:sldMaster ${NSA}><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree>${GROUP_PROPS}</p:spTree></p:cSld>` +
  `<p:clrMap ${CLR_MAP}/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>` +
  `<p:txStyles><p:titleStyle><a:lvl1pPr><a:defRPr sz="4400"/></a:lvl1pPr></p:titleStyle><p:bodyStyle><a:lvl1pPr><a:defRPr sz="2800"/></a:lvl1pPr></p:bodyStyle><p:otherStyle><a:lvl1pPr><a:defRPr sz="1800"/></a:lvl1pPr></p:otherStyle></p:txStyles>` +
  `</p:sldMaster>`;

const LAYOUT =
  `${XML_DECL}<p:sldLayout ${NSA} type="blank" preserve="1"><p:cSld name="Blank"><p:spTree>${GROUP_PROPS}</p:spTree></p:cSld>` +
  `<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`;

const sysClr = (name: string, val: string, last: string) =>
  `<a:${name}><a:sysClr val="${val}" lastClr="${last}"/></a:${name}>`;
const srgb = (name: string, val: string) => `<a:${name}><a:srgbClr val="${val}"/></a:${name}>`;
const solid = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';
const line = (w: number) =>
  `<a:ln w="${w}" cap="flat" cmpd="sng" algn="ctr">${solid}<a:prstDash val="solid"/><a:miter lim="800000"/></a:ln>`;
const fontSet = (latin: string) => `<a:latin typeface="${latin}"/><a:ea typeface=""/><a:cs typeface=""/>`;

/** Theme tối thiểu nhưng đầy đủ (clrScheme 12 màu, fontScheme, fmtScheme đủ 3 mục mỗi danh sách). */
export const THEME =
  `${XML_DECL}<a:theme xmlns:a="${NS.a}" name="FastKit"><a:themeElements>` +
  `<a:clrScheme name="FastKit">${sysClr('dk1', 'windowText', '000000')}${sysClr('lt1', 'window', 'FFFFFF')}` +
  `${srgb('dk2', '44546A')}${srgb('lt2', 'E7E6E6')}${srgb('accent1', '4472C4')}${srgb('accent2', 'ED7D31')}${srgb('accent3', 'A5A5A5')}` +
  `${srgb('accent4', 'FFC000')}${srgb('accent5', '5B9BD5')}${srgb('accent6', '70AD47')}${srgb('hlink', '0563C1')}${srgb('folHlink', '954F72')}</a:clrScheme>` +
  `<a:fontScheme name="FastKit"><a:majorFont>${fontSet('Calibri Light')}</a:majorFont><a:minorFont>${fontSet('Calibri')}</a:minorFont></a:fontScheme>` +
  `<a:fmtScheme name="FastKit"><a:fillStyleLst>${solid}${solid}${solid}</a:fillStyleLst>` +
  `<a:lnStyleLst>${line(6350)}${line(12700)}${line(19050)}</a:lnStyleLst>` +
  `<a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst>` +
  `<a:bgFillStyleLst>${solid}${solid}${solid}</a:bgFillStyleLst></a:fmtScheme>` +
  `</a:themeElements><a:objectDefaults/><a:extraClrSchemeLst/></a:theme>`;

/** Tạo file .pptx (bytes). */
export function buildPptx(opts: PptxOptions): Uint8Array {
  const cx = int(opts.widthEmu, SLIDE_MIN_EMU, SLIDE_MAX_EMU);
  const cy = int(opts.heightEmu, SLIDE_MIN_EMU, SLIDE_MAX_EMU);
  const n = opts.slides.length;
  const parts: Part[] = [];
  const presRels: Rel[] = [
    { id: 'rId1', type: REL_TYPE.slideMaster, target: 'slideMasters/slideMaster1.xml' },
  ];
  const sldIds: string[] = [];
  opts.slides.forEach((s, i) => {
    const k = i + 1;
    const file = `image${k}.${s.ext}`;
    parts.push({ path: `ppt/media/${file}`, data: s.data });
    parts.push({
      path: `ppt/slides/slide${k}.xml`,
      data: slideXml(s, k, cx, cy),
      contentType: CONTENT_TYPE.pptxSlide,
    });
    parts.push({
      path: `ppt/slides/_rels/slide${k}.xml.rels`,
      data: relsXml([
        { id: 'rId1', type: REL_TYPE.slideLayout, target: '../slideLayouts/slideLayout1.xml' },
        { id: 'rId2', type: REL_TYPE.image, target: `../media/${file}` },
      ]),
    });
    presRels.push({ id: `rId${k + 1}`, type: REL_TYPE.slide, target: `slides/slide${k}.xml` });
    sldIds.push(`<p:sldId id="${255 + k}" r:id="rId${k + 1}"/>`);
  });
  presRels.push(
    { id: `rId${n + 2}`, type: REL_TYPE.theme, target: 'theme/theme1.xml' },
    { id: `rId${n + 3}`, type: REL_TYPE.presProps, target: 'presProps.xml' },
    { id: `rId${n + 4}`, type: REL_TYPE.viewProps, target: 'viewProps.xml' },
    { id: `rId${n + 5}`, type: REL_TYPE.tableStyles, target: 'tableStyles.xml' },
  );

  const presentation =
    `${XML_DECL}<p:presentation ${NSA} saveSubsetFonts="1">` +
    `<p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>` +
    (sldIds.length ? `<p:sldIdLst>${sldIds.join('')}</p:sldIdLst>` : '') +
    `<p:sldSz cx="${cx}" cy="${cy}"/><p:notesSz cx="6858000" cy="9144000"/>` +
    `<p:defaultTextStyle><a:lvl1pPr><a:defRPr sz="1800"/></a:lvl1pPr></p:defaultTextStyle>` +
    `</p:presentation>`;

  parts.unshift(
    {
      path: '_rels/.rels',
      data: relsXml([
        { id: 'rId1', type: REL_TYPE.officeDocument, target: 'ppt/presentation.xml' },
        { id: 'rId2', type: REL_TYPE.coreProps, target: 'docProps/core.xml' },
      ]),
    },
    { path: 'ppt/presentation.xml', data: presentation, contentType: CONTENT_TYPE.pptxPresentation },
    { path: 'ppt/_rels/presentation.xml.rels', data: relsXml(presRels) },
    { path: 'ppt/slideMasters/slideMaster1.xml', data: MASTER, contentType: CONTENT_TYPE.pptxSlideMaster },
    {
      path: 'ppt/slideMasters/_rels/slideMaster1.xml.rels',
      data: relsXml([
        { id: 'rId1', type: REL_TYPE.slideLayout, target: '../slideLayouts/slideLayout1.xml' },
        { id: 'rId2', type: REL_TYPE.theme, target: '../theme/theme1.xml' },
      ]),
    },
    { path: 'ppt/slideLayouts/slideLayout1.xml', data: LAYOUT, contentType: CONTENT_TYPE.pptxSlideLayout },
    {
      path: 'ppt/slideLayouts/_rels/slideLayout1.xml.rels',
      data: relsXml([{ id: 'rId1', type: REL_TYPE.slideMaster, target: '../slideMasters/slideMaster1.xml' }]),
    },
    { path: 'ppt/theme/theme1.xml', data: THEME, contentType: CONTENT_TYPE.theme },
    {
      path: 'ppt/presProps.xml',
      data: `${XML_DECL}<p:presentationPr ${NSA}/>`,
      contentType: CONTENT_TYPE.pptxPresProps,
    },
    {
      path: 'ppt/viewProps.xml',
      data: `${XML_DECL}<p:viewPr ${NSA}><p:gridSpacing cx="76200" cy="76200"/></p:viewPr>`,
      contentType: CONTENT_TYPE.pptxViewProps,
    },
    {
      path: 'ppt/tableStyles.xml',
      data: `${XML_DECL}<a:tblStyleLst xmlns:a="${NS.a}" def="{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}"/>`,
      contentType: CONTENT_TYPE.pptxTableStyles,
    },
    {
      path: 'docProps/core.xml',
      data: corePropsXml({ title: opts.title, created: opts.created }),
      contentType: CONTENT_TYPE.coreProps,
    },
  );
  return zipPackage(parts);
}

export const PPTX_MIME = MIME.pptx;
