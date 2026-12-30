/**
 * Bộ đọc XML tối giản, dung thứ lỗi, dùng cho file Office (OOXML) — chạy được cả trình duyệt lẫn Node (test).
 * - scanXml: duyệt kiểu SAX (gọi lại khi mở thẻ / đóng thẻ / gặp chữ), nhanh, không dựng cây → dùng cho sheet lớn.
 * - parseXml: dựng cây nhỏ gọn (workbook, styles, rels, theme…).
 * Tên thẻ bỏ tiền tố namespace ("x:c" → "c"); tên thuộc tính giữ nguyên (VD "r:id").
 * Không hỗ trợ DTD/entity tự khai báo (an toàn trước "billion laughs").
 */

export type Attrs = Record<string, string>;

export interface XmlHandlers {
  open?: (name: string, attrs: Attrs, selfClosing: boolean) => void;
  close?: (name: string) => void;
  text?: (text: string) => void;
}

const NAMED: Record<string, string> = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };

/** Giải mã thực thể XML (&amp; &#123; &#x1F;…). Thực thể lạ được giữ nguyên. */
export function decodeEntities(s: string): string {
  if (s.indexOf('&') < 0) return s;
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const cp = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
    }
    return NAMED[e] ?? m;
  });
}

/** Chuỗi OOXML mã hoá ký tự đặc biệt dạng _xHHHH_ (VD _x000D_ = CR). */
export function decodeOoxmlEscapes(s: string): string {
  if (s.indexOf('_x') < 0) return s;
  return s.replace(/_x([0-9a-f]{4})_/gi, (_, h: string) => String.fromCharCode(parseInt(h, 16)));
}

const localName = (n: string) => {
  const i = n.indexOf(':');
  return i < 0 ? n : n.slice(i + 1);
};

const isSpace = (c: number) => c === 32 || c === 9 || c === 10 || c === 13;

/** Duyệt XML, gọi các hàm xử lý. Dừng sớm nếu handler ném lỗi. */
export function scanXml(xml: string, h: XmlHandlers): void {
  const n = xml.length;
  let i = 0;
  while (i < n) {
    const lt = xml.indexOf('<', i);
    if (lt < 0) {
      if (h.text && i < n) h.text(decodeEntities(xml.slice(i)));
      break;
    }
    if (lt > i && h.text) h.text(decodeEntities(xml.slice(i, lt)));
    const c1 = xml.charCodeAt(lt + 1);
    // <? ... ?>
    if (c1 === 63) {
      const e = xml.indexOf('?>', lt + 2);
      i = e < 0 ? n : e + 2;
      continue;
    }
    // <!-- -->, <![CDATA[ ]]>, <!DOCTYPE>
    if (c1 === 33) {
      if (xml.startsWith('<!--', lt)) {
        const e = xml.indexOf('-->', lt + 4);
        i = e < 0 ? n : e + 3;
      } else if (xml.startsWith('<![CDATA[', lt)) {
        const e = xml.indexOf(']]>', lt + 9);
        const end = e < 0 ? n : e;
        if (h.text) h.text(xml.slice(lt + 9, end));
        i = e < 0 ? n : e + 3;
      } else {
        const e = xml.indexOf('>', lt + 2);
        i = e < 0 ? n : e + 1;
      }
      continue;
    }
    // </name>
    if (c1 === 47) {
      const e = xml.indexOf('>', lt + 2);
      if (e < 0) break;
      h.close?.(localName(xml.slice(lt + 2, e).trim()));
      i = e + 1;
      continue;
    }
    // <name attr="v" ...> (giá trị thuộc tính có thể chứa ">")
    let p = lt + 1;
    while (p < n && !isSpace(xml.charCodeAt(p)) && xml[p] !== '>' && xml[p] !== '/') p++;
    const name = localName(xml.slice(lt + 1, p));
    const attrs: Attrs = {};
    let selfClosing = false;
    for (;;) {
      while (p < n && isSpace(xml.charCodeAt(p))) p++;
      if (p >= n) break;
      const ch = xml[p];
      if (ch === '>') {
        p++;
        break;
      }
      if (ch === '/') {
        selfClosing = true;
        p++;
        continue;
      }
      const ks = p;
      while (p < n && xml[p] !== '=' && xml[p] !== '>' && xml[p] !== '/' && !isSpace(xml.charCodeAt(p))) p++;
      const key = xml.slice(ks, p);
      while (p < n && isSpace(xml.charCodeAt(p))) p++;
      if (xml[p] !== '=') {
        if (key) attrs[key] = '';
        continue;
      }
      p++;
      while (p < n && isSpace(xml.charCodeAt(p))) p++;
      const q = xml[p];
      if (q === '"' || q === "'") {
        const e = xml.indexOf(q, p + 1);
        const end = e < 0 ? n : e;
        attrs[key] = decodeEntities(xml.slice(p + 1, end));
        p = end + 1;
      } else {
        const vs = p;
        while (p < n && !isSpace(xml.charCodeAt(p)) && xml[p] !== '>') p++;
        attrs[key] = decodeEntities(xml.slice(vs, p));
      }
    }
    if (name) {
      h.open?.(name, attrs, selfClosing);
      if (selfClosing) h.close?.(name);
    }
    i = p;
  }
}

export interface XmlNode {
  name: string;
  attrs: Attrs;
  children: XmlNode[];
  /** Chữ nằm trực tiếp trong thẻ (nối lại). */
  text: string;
}

/** Dựng cây XML (cho file nhỏ). Thẻ đóng sai thứ tự được bỏ qua một cách dung thứ. */
export function parseXml(xml: string): XmlNode {
  const root: XmlNode = { name: '#root', attrs: {}, children: [], text: '' };
  const stack: XmlNode[] = [root];
  scanXml(xml, {
    open(name, attrs) {
      const node: XmlNode = { name, attrs, children: [], text: '' };
      stack[stack.length - 1]!.children.push(node);
      stack.push(node);
    },
    close(name) {
      for (let k = stack.length - 1; k > 0; k--) {
        if (stack[k]!.name === name) {
          stack.length = k;
          return;
        }
      }
    },
    text(t) {
      stack[stack.length - 1]!.text += t;
    },
  });
  return root;
}

/** Con trực tiếp đầu tiên có tên. */
export const child = (n: XmlNode | undefined, name: string): XmlNode | undefined =>
  n?.children.find((c) => c.name === name);

/** Các con trực tiếp có tên. */
export const children = (n: XmlNode | undefined, name: string): XmlNode[] =>
  n ? n.children.filter((c) => c.name === name) : [];

/** Theo đường dẫn tên con: path(root, 'workbook', 'sheets'). */
export function path(n: XmlNode | undefined, ...names: string[]): XmlNode | undefined {
  let cur = n;
  for (const nm of names) cur = child(cur, nm);
  return cur;
}

/** Tìm nút con cháu đầu tiên có tên (duyệt theo chiều sâu). */
export function find(n: XmlNode | undefined, name: string): XmlNode | undefined {
  if (!n) return undefined;
  for (const c of n.children) {
    if (c.name === name) return c;
    const f = find(c, name);
    if (f) return f;
  }
  return undefined;
}

/**
 * Thuộc tính theo tên cục bộ, ƯU TIÊN bản có tiền tố namespace: attrLocal(a, 'id') lấy "r:id" (mã quan hệ)
 * trước "id" (VD <p:sldId id="256" r:id="rId2"/>), không có mới lấy "id".
 */
export function attrLocal(attrs: Attrs, local: string): string | undefined {
  for (const k of Object.keys(attrs)) if (k.endsWith(':' + local) && !k.startsWith('xmlns')) return attrs[k];
  return attrs[local];
}
