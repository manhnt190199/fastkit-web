/**
 * LÀM SẠCH PDF ĐẦU RA — gỡ mọi thứ có thể tự chạy hoặc gửi dữ liệu đi khi người dùng mở file:
 *  - /OpenAction kiểu JavaScript/Launch/URI/SubmitForm… (OpenAction là "đích đến" dạng mảng thì giữ).
 *  - /AA (additional actions) ở MỌI chỗ: catalog, trang, annotation, trường form.
 *  - /Names → /JavaScript (script cấp tài liệu).
 *  - /A và /Next kiểu JavaScript/Launch/SubmitForm/ImportData/ResetForm… trên annotation, outline, trường form.
 *  - /AcroForm → /XFA (form XML có thể chứa script) và /NeedsRendering.
 * Ngoài việc gỡ liên kết, chính các đối tượng action nguy hiểm cũng bị XOÁ NỘI DUNG (pdf-lib ghi
 * lại mọi đối tượng trong context, kể cả đối tượng mồ côi), và stream /JS được xoá khỏi context.
 *
 * Chạy được cả trong Node (test) lẫn Web Worker — chỉ dùng pdf-lib, không cần DOM.
 */
import { PDFArray, PDFDict, PDFName, PDFRef, PDFStream, type PDFDocument, type PDFObject } from '@cantoo/pdf-lib';

/** Action bị gỡ ở mọi vị trí (annotation, outline, trường form, chuỗi /Next). */
const DANGEROUS_ACTIONS = new Set([
  'JavaScript',
  'Launch',
  'SubmitForm',
  'ImportData',
  'ResetForm',
  'Rendition', // có thể kèm /JS
  'RichMediaExecute',
  'GoToE', // mở file nhúng
]);
/** Thêm các action không được TỰ CHẠY khi mở file (OpenAction): mở web, mở file khác. */
const DANGEROUS_ON_OPEN = new Set([...DANGEROUS_ACTIONS, 'URI', 'GoToR', 'Named', 'Hide', 'Thread', 'Sound', 'Movie']);

const N = {
  AA: PDFName.of('AA'),
  A: PDFName.of('A'),
  OpenAction: PDFName.of('OpenAction'),
  Next: PDFName.of('Next'),
  S: PDFName.of('S'),
  JS: PDFName.of('JS'),
  Names: PDFName.of('Names'),
  JavaScript: PDFName.of('JavaScript'),
  AcroForm: PDFName.of('AcroForm'),
  XFA: PDFName.of('XFA'),
  NeedsRendering: PDFName.of('NeedsRendering'),
  Kids: PDFName.of('Kids'),
};

export interface SanitizeReport {
  /** Số mục đã gỡ (để test/ghi log; không hiển thị cho người dùng). */
  removed: number;
}

function actionType(obj: PDFObject | undefined): string | null {
  if (!(obj instanceof PDFDict)) return null;
  const s = obj.get(N.S);
  return s instanceof PDFName ? s.decodeText() : null;
}

/** Danh sách các dict trực tiếp (không qua tham chiếu) nằm trong một đối tượng — để duyệt đệ quy. */
function forEachDict(obj: PDFObject, fn: (d: PDFDict) => void, depth = 0): void {
  if (depth > 64) return; // chống cấu trúc lồng bất thường
  if (obj instanceof PDFStream) {
    forEachDict(obj.dict, fn, depth + 1);
  } else if (obj instanceof PDFDict) {
    fn(obj);
    for (const v of obj.values()) if (v instanceof PDFDict || v instanceof PDFArray) forEachDict(v, fn, depth + 1);
  } else if (obj instanceof PDFArray) {
    for (const v of obj.asArray()) if (v instanceof PDFDict || v instanceof PDFArray) forEachDict(v, fn, depth + 1);
  }
}

export function sanitizePdf(doc: PDFDocument): SanitizeReport {
  const ctx = doc.context;
  let removed = 0;
  const look = (o: PDFObject | undefined) => (o instanceof PDFRef ? ctx.lookup(o) : o);

  // Gom mọi dict trong tài liệu: đối tượng gián tiếp + dict lồng trực tiếp bên trong.
  const dicts: PDFDict[] = [];
  for (const [, obj] of ctx.enumerateIndirectObjects()) forEachDict(obj, (d) => dicts.push(d));
  const catalog = doc.catalog as PDFDict;
  if (!dicts.includes(catalog)) forEachDict(catalog, (d) => dicts.push(d));

  // 1) Script cấp tài liệu: /Names → /JavaScript (xoá cả cây tên).
  const names = catalog.lookupMaybe(N.Names, PDFDict);
  if (names?.has(N.JavaScript)) {
    deleteTree(names.get(N.JavaScript));
    names.delete(N.JavaScript);
    removed++;
  }

  // 2) XFA trong AcroForm.
  const acro = catalog.lookupMaybe(N.AcroForm, PDFDict);
  if (acro?.has(N.XFA)) {
    deleteTree(acro.get(N.XFA));
    acro.delete(N.XFA);
    removed++;
  }
  if (catalog.has(N.NeedsRendering)) catalog.delete(N.NeedsRendering);

  // 3) Gỡ liên kết tới action nguy hiểm.
  for (const d of dicts) {
    if (d.has(N.AA)) {
      d.delete(N.AA);
      removed++;
    }
    const open = d.get(N.OpenAction);
    if (open) {
      const t = actionType(look(open));
      if (t && DANGEROUS_ON_OPEN.has(t)) {
        d.delete(N.OpenAction);
        removed++;
      }
    }
    const a = d.get(N.A);
    if (a) {
      const t = actionType(look(a));
      if (t && DANGEROUS_ACTIONS.has(t)) {
        d.delete(N.A);
        removed++;
      }
    }
    const next = d.get(N.Next);
    if (next) {
      const v = look(next);
      if (v instanceof PDFArray) {
        for (let i = v.size() - 1; i >= 0; i--) {
          const t = actionType(look(v.get(i)));
          if (t && DANGEROUS_ACTIONS.has(t)) {
            v.remove(i);
            removed++;
          }
        }
        if (v.size() === 0) d.delete(N.Next);
      } else {
        const t = actionType(v);
        if (t && DANGEROUS_ACTIONS.has(t)) {
          d.delete(N.Next);
          removed++;
        }
      }
    }
  }

  // 4) Vô hiệu hoá chính các đối tượng action nguy hiểm còn sót (kể cả đối tượng mồ côi).
  for (const d of dicts) {
    const t = actionType(d);
    if (!t || !DANGEROUS_ACTIONS.has(t)) continue;
    const js = d.get(N.JS);
    if (js instanceof PDFRef) ctx.delete(js);
    for (const k of d.keys()) d.delete(k);
    removed++;
  }

  return { removed };

  /** Xoá các đối tượng gián tiếp thuộc một cây (cây tên JavaScript, các stream XFA). */
  function deleteTree(root: PDFObject | undefined) {
    const seen = new Set<PDFRef>();
    const visit = (o: PDFObject | undefined, depth: number) => {
      if (!o || depth > 32) return;
      if (o instanceof PDFRef) {
        if (seen.has(o)) return;
        seen.add(o);
        const target = ctx.lookup(o);
        ctx.delete(o);
        visit(target, depth + 1);
        return;
      }
      if (o instanceof PDFArray) for (const v of o.asArray()) visit(v, depth + 1);
      else if (o instanceof PDFDict) {
        // Cây tên: chỉ đi theo /Kids và /Names (không lần theo /Parent hay tham chiếu ngược khác).
        for (const [k, v] of o.entries()) if (k === N.Kids || k === N.Names || k === N.JS) visit(v, depth + 1);
        // Action JavaScript trực tiếp bên trong cây tên
        if (o.has(N.S)) for (const k of o.keys()) o.delete(k);
      }
    };
    visit(root, 0);
  }
}
