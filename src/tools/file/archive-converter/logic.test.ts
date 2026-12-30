import { describe, expect, it } from 'vitest';
import { defaultOutput, outputName } from './logic';

describe('archive-converter logic', () => {
  it('picks the output format from variant and input kind', () => {
    expect(defaultOutput('rar-zip', 'rar')).toBe('zip');
    expect(defaultOutput('7z-zip', null)).toBe('zip');
    expect(defaultOutput(undefined, 'zip')).toBe('tgz');
    expect(defaultOutput(undefined, 'gz')).toBe('zip');
  });
  it('builds output names without double extensions', () => {
    expect(outputName('bao-cao.tar.gz', 'zip')).toBe('bao-cao.zip');
    expect(outputName('du-lieu.zip', 'tgz')).toBe('du-lieu.tar.gz');
    expect(outputName('anh.7z', 'zip')).toBe('anh.zip');
  });
});
