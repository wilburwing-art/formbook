export type UnitSystem = 'mm' | 'in';

export function formatDimension(valueMm: number, units: UnitSystem): string {
  if (units === 'in') return (valueMm / 25.4).toFixed(2) + '"';
  return valueMm.toFixed(1) + 'mm';
}

export function formatDimensionInt(valueMm: number, units: UnitSystem): string {
  if (units === 'in') return (valueMm / 25.4).toFixed(2) + '"';
  return valueMm.toFixed(0) + 'mm';
}

export function formatVolume(ml: number, units: UnitSystem): string {
  if (units === 'in') return (ml / 29.5735).toFixed(1) + ' oz';
  return ml.toFixed(0) + ' mL';
}

export function formatWeight(grams: number, units: UnitSystem): string {
  if (units === 'in') return (grams / 453.592).toFixed(2) + ' lb';
  return grams.toFixed(0) + ' g';
}

export function formatArea(mm2: number, units: UnitSystem): string {
  if (units === 'in') return (mm2 / 645.16).toFixed(0) + ' in²';
  return (mm2 / 100).toFixed(0) + ' cm²';
}

export function mmToIn(mm: number): number { return mm / 25.4; }
export function inToMm(inches: number): number { return inches * 25.4; }
