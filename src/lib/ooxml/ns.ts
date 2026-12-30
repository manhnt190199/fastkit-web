/**
 * Namespace và kiểu quan hệ (relationship type) của Office Open XML (ECMA-376, bản Transitional).
 *
 * Đây là CHUỖI ĐỊNH DANH cố định của chuẩn, không phải địa chỉ mạng: không bao giờ được tải hay truy cập.
 * Các domain namespace này nằm trong scripts/allowed-hosts.json.
 */
const OX = 'http://schemas.openxmlformats.org/';
const PURL = 'http://purl.org/';
const W3 = 'http://www.w3.org/';

export const NS = {
  contentTypes: `${OX}package/2006/content-types`,
  packageRels: `${OX}package/2006/relationships`,
  coreProps: `${OX}package/2006/metadata/core-properties`,
  dc: `${PURL}dc/elements/1.1/`,
  dcterms: `${PURL}dc/terms/`,
  xsi: `${W3}2001/XMLSchema-instance`,
  /** Tiền tố r: (r:id, r:embed) trong các phần của tài liệu. */
  r: `${OX}officeDocument/2006/relationships`,
  w: `${OX}wordprocessingml/2006/main`,
  wp: `${OX}drawingml/2006/wordprocessingDrawing`,
  a: `${OX}drawingml/2006/main`,
  pic: `${OX}drawingml/2006/picture`,
  p: `${OX}presentationml/2006/main`,
  sml: `${OX}spreadsheetml/2006/main`,
} as const;

const REL = `${OX}officeDocument/2006/relationships/`;

/** Kiểu quan hệ trong file .rels. */
export const REL_TYPE = {
  officeDocument: `${REL}officeDocument`,
  coreProps: `${OX}package/2006/relationships/metadata/core-properties`,
  extendedProps: `${REL}extended-properties`,
  styles: `${REL}styles`,
  settings: `${REL}settings`,
  image: `${REL}image`,
  worksheet: `${REL}worksheet`,
  sharedStrings: `${REL}sharedStrings`,
  theme: `${REL}theme`,
  slide: `${REL}slide`,
  slideMaster: `${REL}slideMaster`,
  slideLayout: `${REL}slideLayout`,
  presProps: `${REL}presProps`,
  viewProps: `${REL}viewProps`,
  tableStyles: `${REL}tableStyles`,
} as const;

const CT = 'application/vnd.openxmlformats-';

/** Content type của từng loại phần (part). */
export const CONTENT_TYPE = {
  rels: `${CT}package.relationships+xml`,
  xml: 'application/xml',
  jpeg: 'image/jpeg',
  png: 'image/png',
  coreProps: `${CT}package.core-properties+xml`,
  docxDocument: `${CT}officedocument.wordprocessingml.document.main+xml`,
  docxStyles: `${CT}officedocument.wordprocessingml.styles+xml`,
  docxSettings: `${CT}officedocument.wordprocessingml.settings+xml`,
  xlsxWorkbook: `${CT}officedocument.spreadsheetml.sheet.main+xml`,
  xlsxSheet: `${CT}officedocument.spreadsheetml.worksheet+xml`,
  xlsxStyles: `${CT}officedocument.spreadsheetml.styles+xml`,
  xlsxSharedStrings: `${CT}officedocument.spreadsheetml.sharedStrings+xml`,
  pptxPresentation: `${CT}officedocument.presentationml.presentation.main+xml`,
  pptxSlide: `${CT}officedocument.presentationml.slide+xml`,
  pptxSlideMaster: `${CT}officedocument.presentationml.slideMaster+xml`,
  pptxSlideLayout: `${CT}officedocument.presentationml.slideLayout+xml`,
  pptxPresProps: `${CT}officedocument.presentationml.presProps+xml`,
  pptxViewProps: `${CT}officedocument.presentationml.viewProps+xml`,
  pptxTableStyles: `${CT}officedocument.presentationml.tableStyles+xml`,
  theme: `${CT}officedocument.theme+xml`,
} as const;

/** MIME của file kết quả (dùng khi tạo Blob để tải về). */
export const MIME = {
  docx: `${CT}officedocument.wordprocessingml.document`,
  xlsx: `${CT}officedocument.spreadsheetml.sheet`,
  pptx: `${CT}officedocument.presentationml.presentation`,
} as const;
