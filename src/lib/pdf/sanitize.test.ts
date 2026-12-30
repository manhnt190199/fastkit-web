import { describe, expect, it } from 'vitest';
import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFStream,
  PDFString,
  type PDFObject,
} from '@cantoo/pdf-lib';
import { sanitizePdf } from './sanitize';
import { loadPdf, savePdf } from './pdflib';

const latin1 = (b: Uint8Array) => Buffer.from(b).toString('latin1');

/** Tạo PDF "độc": OpenAction JS, Names/JavaScript, annotation có /AA và /A Launch, outline /A JS, XFA. */
async function makeEvilPdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([300, 300]);
  page.drawText('hello', { x: 20, y: 250, size: 18 });
  const ctx = doc.context;

  // 1) OpenAction JavaScript (gián tiếp) + stream /JS
  const jsStream = ctx.stream('app.alert("stream js")');
  const openRef = ctx.register(
    ctx.obj({ Type: 'Action', S: 'JavaScript', JS: ctx.register(jsStream), Next: [ctx.obj({ S: 'Launch', F: PDFString.of('calc.exe') })] }),
  );
  doc.catalog.set(PDFName.of('OpenAction'), openRef);

  // 2) /Names → /JavaScript (cây tên)
  const docJs = ctx.register(ctx.obj({ S: 'JavaScript', JS: PDFString.of('app.alert("doc level")') }));
  const jsTree = ctx.register(ctx.obj({ Names: [PDFHexString.fromText('init'), docJs] }));
  doc.catalog.set(PDFName.of('Names'), ctx.obj({ JavaScript: jsTree }));

  // 3) /AA ở catalog và trang
  doc.catalog.set(PDFName.of('AA'), ctx.obj({ WC: ctx.obj({ S: 'JavaScript', JS: PDFString.of('app.alert("close")') }) }));
  page.node.set(PDFName.of('AA'), ctx.obj({ O: ctx.obj({ S: 'JavaScript', JS: PDFString.of('app.alert("page open")') }) }));

  // 4) Annotation link: /AA + /A Launch; annotation thứ hai: /A URI hợp lệ (phải được GIỮ)
  const evilAnnot = ctx.obj({
    Type: 'Annot',
    Subtype: 'Link',
    Rect: [0, 0, 100, 100],
    A: ctx.obj({ S: 'Launch', F: PDFString.of('evil.exe') }),
    AA: ctx.obj({ E: ctx.obj({ S: 'JavaScript', JS: PDFString.of('app.alert("enter")') }) }),
  });
  const linkAnnot = ctx.obj({
    Type: 'Annot',
    Subtype: 'Link',
    Rect: [100, 0, 200, 100],
    A: ctx.obj({ S: 'URI', URI: PDFString.of('https://example.org/') }),
  });
  page.node.set(PDFName.of('Annots'), ctx.obj([ctx.register(evilAnnot), linkAnnot]));

  // 5) Outline có /A JavaScript
  const outlinesRef = ctx.nextRef();
  const itemRef = ctx.register(
    ctx.obj({ Title: PDFString.of('Muc 1'), Parent: outlinesRef, A: ctx.obj({ S: 'JavaScript', JS: PDFString.of('app.alert(1)') }) }),
  );
  ctx.assign(outlinesRef, ctx.obj({ Type: 'Outlines', First: itemRef, Last: itemRef, Count: 1 }));
  doc.catalog.set(PDFName.of('Outlines'), outlinesRef);

  // 6) AcroForm có XFA
  doc.catalog.set(PDFName.of('AcroForm'), ctx.obj({ Fields: [], XFA: ctx.register(ctx.stream('<xdp:xdp><script>x</script></xdp:xdp>')) }));

  return doc.save({ useObjectStreams: false });
}

/** Duyệt toàn bộ đối tượng, gom tên khoá + giá trị PDFName để tìm dấu vết script. */
function collectNames(doc: PDFDocument): Set<string> {
  const out = new Set<string>();
  const visit = (o: PDFObject, depth: number) => {
    if (depth > 50) return;
    if (o instanceof PDFStream) visit(o.dict, depth + 1);
    else if (o instanceof PDFDict) {
      for (const [k, v] of o.entries()) {
        out.add(k.decodeText());
        visit(v, depth + 1);
      }
    } else if (o instanceof PDFArray) o.asArray().forEach((v) => visit(v, depth + 1));
    else if (o instanceof PDFName) out.add(o.decodeText());
  };
  for (const [, obj] of doc.context.enumerateIndirectObjects()) visit(obj, 0);
  return out;
}

describe('sanitizePdf', () => {
  it('PDF mẫu thật sự chứa script trước khi làm sạch (kiểm tra test có ý nghĩa)', async () => {
    const s = latin1(await makeEvilPdf());
    expect(s).toContain('/JavaScript');
    expect(s).toContain('/JS');
    expect(s).toContain('/AA');
    expect(s).toContain('/Launch');
    expect(s).toContain('/XFA');
  });

  it('gỡ sạch OpenAction, Names/JavaScript, /AA, action nguy hiểm và XFA', async () => {
    const doc = await PDFDocument.load(await makeEvilPdf());
    const report = sanitizePdf(doc);
    expect(report.removed).toBeGreaterThan(0);
    const bytes = await doc.save({ useObjectStreams: false });
    const s = latin1(bytes);
    for (const needle of ['/JavaScript', '/JS', '/AA', '/Launch', '/XFA', '/OpenAction', 'app.alert', 'calc.exe', 'evil.exe']) {
      expect(s, needle).not.toContain(needle);
    }
    // Link URI bình thường vẫn được giữ, nội dung trang còn nguyên
    expect(s).toContain('/URI');
    const again = await PDFDocument.load(bytes);
    expect(again.getPageCount()).toBe(1);
    const names = collectNames(again);
    for (const n of ['JavaScript', 'JS', 'AA', 'Launch', 'XFA', 'OpenAction']) expect(names.has(n), n).toBe(false);
    expect(again.catalog.lookupMaybe(PDFName.of('Outlines'), PDFDict)).toBeDefined();
  });

  it('savePdf (object streams) cũng làm sạch — kiểm tra sau khi nạp lại', async () => {
    const doc = await loadPdf(await makeEvilPdf());
    const bytes = await savePdf(doc);
    const again = await PDFDocument.load(bytes);
    const names = collectNames(again);
    for (const n of ['JavaScript', 'JS', 'AA', 'Launch', 'XFA', 'OpenAction']) expect(names.has(n), n).toBe(false);
    expect(latin1(bytes)).not.toContain('/JavaScript');
  });

  it('script thêm bằng addJavaScript (chờ nhúng lúc lưu) cũng bị gỡ', async () => {
    const doc = await PDFDocument.create();
    doc.addPage();
    doc.addJavaScript('hello', 'app.alert("hi")');
    const bytes = await savePdf(doc);
    expect(collectNames(await PDFDocument.load(bytes)).has('JavaScript')).toBe(false);
  });

  it('giữ OpenAction dạng đích đến (mảng), không phải action', async () => {
    const doc = await PDFDocument.create();
    const p = doc.addPage();
    doc.catalog.set(PDFName.of('OpenAction'), doc.context.obj([p.ref, PDFName.of('Fit')]));
    sanitizePdf(doc);
    expect(doc.catalog.has(PDFName.of('OpenAction'))).toBe(true);
  });
});

describe('loadPdf', () => {
  it('PDF có mật khẩu mở → lỗi code encrypted', async () => {
    const doc = await PDFDocument.create();
    doc.addPage();
    doc.encrypt({ userPassword: 'secret', ownerPassword: 'owner' });
    const bytes = await doc.save();
    await expect(loadPdf(bytes)).rejects.toMatchObject({ code: 'encrypted' });
  });

  it('PDF chỉ có mật khẩu chủ sở hữu vẫn mở được', async () => {
    const doc = await PDFDocument.create();
    doc.addPage();
    doc.encrypt({ userPassword: '', ownerPassword: 'owner' });
    const bytes = await doc.save();
    const loaded = await loadPdf(bytes);
    expect(loaded.getPageCount()).toBe(1);
  });

  it('quá số trang cho phép → tooManyPages; dữ liệu rác → decode', async () => {
    const doc = await PDFDocument.create();
    doc.addPage();
    doc.addPage();
    const bytes = await doc.save();
    await expect(loadPdf(bytes, 1)).rejects.toMatchObject({ code: 'tooManyPages' });
    await expect(loadPdf(new TextEncoder().encode('not a pdf'))).rejects.toMatchObject({ code: 'decode' });
  });
});
