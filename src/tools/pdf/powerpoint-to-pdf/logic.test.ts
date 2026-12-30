import { describe, expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import { captureOrder, isHiddenSlide, parsePresentationXml, readPresentation } from './logic';

const PRES = `<?xml version="1.0"?><p:presentation xmlns:p="urn:p" xmlns:r="urn:r">
<p:sldIdLst><p:sldId id="256" r:id="rId3"/><p:sldId id="257" r:id="rId2"/><p:sldId id="258" r:id="rId4"/></p:sldIdLst>
<p:sldSz cx="12192000" cy="6858000"/></p:presentation>`;
const RELS = `<Relationships><Relationship Id="rId1" Target="slideMasters/slideMaster1.xml"/><Relationship Id="rId2" Target="slides/slide1.xml"/><Relationship Id="rId3" Target="slides/slide2.xml"/><Relationship Id="rId4" Target="/ppt/slides/slide3.xml"/></Relationships>`;

describe('presentation', () => {
  it('khổ slide 16:9 và thứ tự trình chiếu theo sldIdLst', () => {
    const p = parsePresentationXml(PRES, RELS);
    expect(p.widthPt).toBe(960);
    expect(p.heightPt).toBe(540);
    expect(p.slides).toEqual(['ppt/slides/slide2.xml', 'ppt/slides/slide1.xml', 'ppt/slides/slide3.xml']);
  });

  it('thiếu khổ → 4:3 mặc định', () => {
    const p = parsePresentationXml('<presentation/>', '');
    expect([p.widthPt, p.heightPt]).toEqual([720, 540]);
    expect(p.slides).toEqual([]);
  });

  it('slide ẩn', () => {
    expect(isHiddenSlide('<?xml?><p:sld xmlns:p="urn:p" show="0"><p:cSld/></p:sld>')).toBe(true);
    expect(isHiddenSlide('<p:sld xmlns:p="urn:p"><p:cSld show="0"/></p:sld>')).toBe(false);
    expect(isHiddenSlide('<sld show="1"/>')).toBe(false);
  });

  it('đọc từ file pptx', () => {
    const z = zipSync({
      'ppt/presentation.xml': strToU8(PRES),
      'ppt/_rels/presentation.xml.rels': strToU8(RELS),
      'ppt/slides/slide1.xml': strToU8('<p:sld show="0"/>'),
      'ppt/slides/slide2.xml': strToU8('<p:sld/>'),
      'ppt/slides/slide3.xml': strToU8('<p:sld/>'),
      'ppt/media/image1.png': new Uint8Array(10),
    });
    const p = readPresentation(z);
    expect([...p.hidden]).toEqual(['ppt/slides/slide1.xml']);
    // pptx-preview dựng theo số trong tên file: slide1, slide2, slide3
    expect(
      captureOrder(['ppt/slides/slide1.xml', 'ppt/slides/slide2.xml', 'ppt/slides/slide3.xml'], p),
    ).toEqual([1, 2]);
  });

  it('thiếu thông tin thứ tự → giữ thứ tự dựng', () => {
    expect(captureOrder(['a', 'b'], { slides: [], hidden: new Set() })).toEqual([0, 1]);
    expect(captureOrder(['a', 'b'], { slides: ['x'], hidden: new Set() })).toEqual([0, 1]);
  });
});
