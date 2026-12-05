import { describe, expect, it } from 'vitest';
import { HexToRgb, IsValidHex, NormalizeHex, ParseColorString, RgbToHex, SafeHex } from './ColorUtils';

describe('NormalizeHex', () => {
  it('expands shorthand and uppercases with a leading hash', () => {
    expect(NormalizeHex('abc')).toBe('#AABBCC');
    expect(NormalizeHex('  #a1b2c3  ')).toBe('#A1B2C3');
  });

  it('rejects malformed values', () => {
    expect(NormalizeHex('#12345')).toBeNull();
    expect(NormalizeHex('#gggggg')).toBeNull();
    expect(NormalizeHex('')).toBeNull();
  });
});

describe('SafeHex', () => {
  it('falls back to black only for invalid input', () => {
    expect(SafeHex('#ff0000')).toBe('#FF0000');
    expect(SafeHex('nope')).toBe('#000000');
  });
});

describe('IsValidHex', () => {
  it('matches NormalizeHex', () => {
    expect(IsValidHex('#fff')).toBe(true);
    expect(IsValidHex('#ffff')).toBe(false);
  });
});

describe('RgbToHex and HexToRgb', () => {
  it('round trip channels', () => {
    expect(RgbToHex([255, 0, 128])).toBe('#FF0080');
    expect(RgbToHex([-5, 300, 12.6])).toBe('#00FF0D');
    expect(HexToRgb('#FF0080')).toEqual([255, 0, 128]);
    expect(HexToRgb('#fff')).toEqual([255, 255, 255]);
    expect(HexToRgb('#12345')).toBeNull();
  });
});

describe('ParseColorString', () => {
  it('clamps channels and ignores non numeric tokens', () => {
    expect(ParseColorString('[255, 0, 128, 1]')).toEqual([255, 0, 128, 1]);
    expect(ParseColorString('300, -2, abc')).toEqual([255, 0, 0]);
  });
});
