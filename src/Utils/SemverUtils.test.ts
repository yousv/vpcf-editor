import { describe, expect, it } from 'vitest';
import { CompareSemver } from './SemverUtils';

describe('CompareSemver', () => {
  it('orders numeric components', () => {
    expect(CompareSemver('1.0.0', '0.9.5')).toBe(1);
    expect(CompareSemver('1.0.0', '1.0.1')).toBe(-1);
    expect(CompareSemver('1.2.3', '1.2.3')).toBe(0);
  });

  it('accepts a leading v and pre release suffixes', () => {
    expect(CompareSemver('v2.0.0-beta.1', '1.9.9')).toBe(1);
  });

  it('returns NaN for malformed versions', () => {
    expect(Number.isNaN(CompareSemver('1.0', '1.0.0'))).toBe(true);
    expect(Number.isNaN(CompareSemver('latest', '1.0.0'))).toBe(true);
  });
});
