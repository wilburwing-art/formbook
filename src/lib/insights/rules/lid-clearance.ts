import type { InsightRule, InsightResult, InsightInput, InsightWarning } from '../types';
import { EMPTY_RESULT } from '../types';

function compute(input: InsightInput): InsightResult {
  const { design } = input;
  if (!design.lid) return EMPTY_RESULT;

  const { params, style: _style } = design.lid;
  const seatType = params.seatType;
  const warnings: InsightWarning[] = [];

  // Gallery depth check
  if (seatType === 'gallery') {
    const depth = params.galleryDepthMm ?? 5;
    if (depth < 5) {
      warnings.push({
        severity: 'warning',
        message: `Gallery depth ${depth}mm — below 5mm risks lid dislodging during use`,
        shortMessage: `Gallery ${depth}mm`,
      });
    }
  }

  // Flange/plug depth check
  if (seatType === 'flange' || seatType === 'plug') {
    const depth = params.flangeDepthMm ?? 8;
    if (depth < 5) {
      warnings.push({
        severity: 'caution',
        message: `${seatType === 'flange' ? 'Flange' : 'Plug'} depth ${depth}mm — may not seat securely`,
        shortMessage: `${seatType} ${depth}mm`,
      });
    }
  }

  // Inset depth check
  if (seatType === 'inset') {
    const depth = params.insetDepthMm ?? 5;
    if (depth < 3) {
      warnings.push({
        severity: 'caution',
        message: `Inset depth ${depth}mm — below 3mm may rattle or shift`,
        shortMessage: `Inset ${depth}mm`,
      });
    }
  }

  // Glaze clearance check: typical glaze layer is 0.3-0.5mm per surface.
  // Gallery/inset/plug seats need 1-2mm total clearance for glaze on both
  // contact surfaces. The hardcoded clearances in assembly.ts are:
  // flange: 2mm, inset: 0.5mm, plug: 1mm.
  if (seatType === 'inset') {
    // 0.5mm clearance is very tight for glazed surfaces
    warnings.push({
      severity: 'caution',
      message: 'Inset seat has 0.5mm clearance — may bind if both surfaces are glazed. Consider wax-resist on the seat or increasing depth.',
    });
  }

  // Lid wall thickness vs vessel wall thickness
  const lidWt = params.lidWallThicknessMm ?? (design.vessel.wallThicknessMm * 0.7);
  const vesselWt = design.vessel.wallThicknessMm;
  if (lidWt < vesselWt * 0.5) {
    warnings.push({
      severity: 'caution',
      message: `Lid wall ${lidWt.toFixed(1)}mm is less than half the vessel wall ${vesselWt.toFixed(1)}mm — may warp during firing`,
    });
  }

  return {
    warnings,
    metrics: [],
    overlays: [],
  };
}

export const lidClearance: InsightRule = {
  id: 'lid-clearance',
  name: 'Lid seating geometry',
  category: 'fit',
  description:
    'Checks gallery/flange/inset depth and clearance for lidded forms. ' +
    'A gallery depth of at least 5mm prevents casual dislodging. Clearance ' +
    'between lid and seat should be 1\u20132mm to account for glaze thickness ' +
    'while still fitting snugly. Glazed inset seats with less than 1mm ' +
    'clearance risk binding.',
  compute,
  defaultEnabled: true,
  defaultForForms: ['jar', 'teapot', 'casserole', 'canister', 'sugar-bowl'],
};
