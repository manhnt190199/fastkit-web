import { describe, expect, it } from 'vitest';
import { isOwnRejection, isOwnScriptError } from './track';

const O = 'https://example.com';

describe('isOwnScriptError', () => {
  it('báo lỗi từ file JS của site', () => {
    expect(isOwnScriptError('x is not defined', `${O}/_astro/Tool.abc.js`, true, O)).toBe(true);
    expect(isOwnScriptError('boom', `${O}/sw.js`, true, O)).toBe(true);
  });
  it('bỏ qua "Script error." bị che (trình duyệt trong app, script khác nguồn)', () => {
    expect(isOwnScriptError('Script error.', '', false, O)).toBe(false);
    expect(isOwnScriptError('Uncaught Script error', '', false, O)).toBe(false);
  });
  it('bỏ qua mã do app chèn vào trang HTML (VD zaloJSV2 @/:1)', () => {
    expect(isOwnScriptError("Can't find variable: zaloJSV2", `${O}/`, true, O)).toBe(false);
    expect(isOwnScriptError('oops', `${O}/ghep-pdf`, true, O)).toBe(false);
  });
  it('bỏ qua lỗi từ tên miền khác / extension', () => {
    expect(isOwnScriptError('oops', 'https://example.org/a.js', true, O)).toBe(false);
    expect(isOwnScriptError('oops', 'chrome-extension://abc/x.js', true, O)).toBe(false);
  });
  it('vẫn báo lỗi thật không có tên file', () => {
    expect(isOwnScriptError('Something failed', '', true, O)).toBe(true);
  });
});

describe('isOwnRejection', () => {
  it('bỏ qua lỗi của extension (VD ví MetaMask)', () => {
    expect(isOwnRejection('Failed to connect to MetaMask', '', O)).toBe(false);
    expect(isOwnRejection('boom', 'Error: boom\n    at x (chrome-extension://abcdef/inpage.js:1:2)', O)).toBe(false);
    expect(isOwnRejection('boom', 'x@moz-extension://abc/content.js:3:4', O)).toBe(false);
    expect(isOwnRejection('boom', 'Error: boom\n    at https://example.org/lib.js:1:1', O)).toBe(false);
  });
  it('vẫn báo lỗi từ file của site hoặc không có stack', () => {
    expect(isOwnRejection('x is undefined', `TypeError: x\n    at f (${O}/_astro/Tool.abc.js:10:5)`, O)).toBe(true);
    expect(isOwnRejection('network', '', O)).toBe(true);
    expect(isOwnRejection('oom', 'RuntimeError: oom\n    at wasm://wasm/00a1b2c3:wasm-function[5]:0x1f', O)).toBe(true);
  });
});

describe('script do Oneshield (iNET) chèn vào trang', () => {
  const O = 'https://example.com';
  it('lỗi từ /_rum/ và /_osh-cs/ không ghi nhận', () => {
    expect(isOwnScriptError('this.i.at is not a function', `${O}/_rum/beacon.js`, true, O)).toBe(false);
    expect(isOwnScriptError('x', `${O}/_osh-cs/widget.js`, true, O)).toBe(false);
    expect(isOwnRejection('t.entries.at is not a function', `TypeError: t.entries.at is not a function\n    at e.flush (${O}/_rum/beacon.js:1:2345)`, O)).toBe(false);
    // stack có cả file của site → vẫn ghi nhận
    expect(isOwnRejection('boom', `Error: boom\n at a (${O}/_rum/beacon.js:1:2)\n at b (${O}/_astro/Tool.abc.js:3:4)`, O)).toBe(true);
  });
});

