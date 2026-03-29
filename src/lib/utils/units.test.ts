import { describe, it, expect } from 'vitest';
import {
  formatDimension,
  formatDimensionInt,
  formatVolume,
  formatWeight,
  formatArea,
  mmToIn,
  inToMm,
} from './units';

describe('formatDimension', () => {
  it('formats mm', () => {
    expect(formatDimension(100, 'mm')).toBe('100.0mm');
    expect(formatDimension(25.4, 'mm')).toBe('25.4mm');
  });

  it('formats inches', () => {
    expect(formatDimension(25.4, 'in')).toBe('1.00"');
    expect(formatDimension(50.8, 'in')).toBe('2.00"');
  });
});

describe('formatDimensionInt', () => {
  it('formats mm as integer', () => {
    expect(formatDimensionInt(100.7, 'mm')).toBe('101mm');
  });

  it('formats inches with decimals', () => {
    expect(formatDimensionInt(25.4, 'in')).toBe('1.00"');
  });
});

describe('formatVolume', () => {
  it('formats mL', () => {
    expect(formatVolume(500, 'mm')).toBe('500 mL');
  });

  it('formats oz', () => {
    expect(formatVolume(29.5735, 'in')).toBe('1.0 oz');
  });
});

describe('formatWeight', () => {
  it('formats grams', () => {
    expect(formatWeight(1000, 'mm')).toBe('1000 g');
  });

  it('formats pounds', () => {
    expect(formatWeight(453.592, 'in')).toBe('1.00 lb');
  });
});

describe('formatArea', () => {
  it('formats cm²', () => {
    expect(formatArea(10000, 'mm')).toBe('100 cm²');
  });

  it('formats in²', () => {
    expect(formatArea(645.16, 'in')).toBe('1 in²');
  });
});

describe('mmToIn / inToMm', () => {
  it('converts mm to inches', () => {
    expect(mmToIn(25.4)).toBeCloseTo(1);
    expect(mmToIn(0)).toBe(0);
  });

  it('converts inches to mm', () => {
    expect(inToMm(1)).toBeCloseTo(25.4);
    expect(inToMm(0)).toBe(0);
  });

  it('round-trips', () => {
    expect(inToMm(mmToIn(100))).toBeCloseTo(100);
  });
});
