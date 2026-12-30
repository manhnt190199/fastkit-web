import { describe, expect, it } from 'vitest';
import { formatXml, lineCol, normalizeTag, parseBrowserError, tokenize, XmlError } from './logic';

const pretty = (s: string, removeComments = false) => formatXml(s, { indent: '  ', removeComments });
const minify = (s: string, removeComments = false) => formatXml(s, { indent: null, removeComments });

function err(s: string) {
  try {
    pretty(s);
  } catch (e) {
    return e as XmlError;
  }
  throw new Error('không báo lỗi');
}

describe('xml-formatter', () => {
  const src = '<?xml version="1.0" encoding="UTF-8"?><HDon><!-- ghi chú --><TTChung><PBan>2.0.1</PBan><THDon>Hoá đơn GTGT</THDon><Trong/></TTChung><DSHHDVu><HHDVu STT="1"><Ten><![CDATA[Bánh & kẹo]]></Ten></HHDVu></DSHHDVu></HDon>';
  it('làm đẹp có thụt lề, giữ chữ ngắn trên một dòng', () => {
    expect(pretty(src)).toBe(
      [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<HDon>',
        '  <!-- ghi chú -->',
        '  <TTChung>',
        '    <PBan>2.0.1</PBan>',
        '    <THDon>Hoá đơn GTGT</THDon>',
        '    <Trong/>',
        '  </TTChung>',
        '  <DSHHDVu>',
        '    <HHDVu STT="1">',
        '      <Ten><![CDATA[Bánh & kẹo]]></Ten>',
        '    </HHDVu>',
        '  </DSHHDVu>',
        '</HDon>',
      ].join('\n'),
    );
    expect(formatXml('<a><b>x</b></a>', { indent: '\t', removeComments: false })).toBe('<a>\n\t<b>x</b>\n</a>');
  });
  it('rút gọn và bỏ chú thích', () => {
    expect(minify(pretty(src))).toBe(src);
    expect(minify(src, true)).toBe(src.replace('<!-- ghi chú -->', ''));
    expect(minify('<a>\n  <b> giữ  nguyên </b>\n</a>')).toBe('<a><b> giữ  nguyên </b></a>');
  });
  it('chuẩn hoá khoảng trắng trong thẻ nhưng giữ giá trị thuộc tính', () => {
    expect(normalizeTag('<a   x = "1  2"\n   y=\'>\'  />')).toBe('<a x="1  2" y=\'>\' />');
    expect(tokenize('<a href="x>y">t</a>').map((t) => t.type)).toEqual(['open', 'text', 'close']);
    expect(pretty('<!DOCTYPE note [<!ENTITY x "y">]><note>&x;</note>')).toBe(
      '<!DOCTYPE note [<!ENTITY x "y">]>\n<note>&x;</note>',
    );
  });
  it('báo lỗi cấu trúc với vị trí', () => {
    expect(err('')).toMatchObject({ code: 'empty' });
    expect(err('<a><b></a>')).toMatchObject({ code: 'mismatch', tag: 'a', expected: 'b', pos: 6 });
    expect(err('<a></a></b>')).toMatchObject({ code: 'unexpectedClose', tag: 'b' });
    expect(err('<a><b>')).toMatchObject({ code: 'unclosedElement', tag: 'b' });
    expect(err('<a/><b/>')).toMatchObject({ code: 'multipleRoots' });
    expect(err('<a><!-- x</a>')).toMatchObject({ code: 'unclosedComment' });
    expect(err('<a x="1"')).toMatchObject({ code: 'unclosedTag' });
    expect(err('xin chào')).toMatchObject({ code: 'textOutside' });
    expect(err('<1a/>')).toMatchObject({ code: 'badTag' });
  });
  it('dòng/cột', () => {
    expect(lineCol('ab\ncd\nef', 7)).toEqual({ line: 3, col: 2 });
    expect(lineCol('abc', 0)).toEqual({ line: 1, col: 1 });
  });
  it('đọc lỗi DOMParser của các trình duyệt', () => {
    expect(parseBrowserError('This page contains the following errors:error on line 3 at column 5: Opening and ending tag mismatch: b line 2 and a\nBelow is a rendering of the page up to the first error.')).toEqual({
      line: 3,
      col: 5,
      message: 'Opening and ending tag mismatch: b line 2 and a',
    });
    expect(parseBrowserError('XML Parsing Error: mismatched tag. Expected: </b>.\nLocation: about:blank\nLine Number 2, Column 8:')).toMatchObject({
      line: 2,
      col: 8,
      message: 'mismatched tag. Expected: </b>.',
    });
  });
});
