import type { InsightRule, InsightResult, InsightInput, InsightWarning } from '../types';
import { EMPTY_RESULT } from '../types';

function compute(input: InsightInput): InsightResult {
  const { design } = input;
  if (!design.handle) return EMPTY_RESULT;

  const handle = design.handle;

  // Inner clearance = projection minus handle thickness
  // (the space your fingers fit through)
  const projection = handle.loopParams?.projectionMm
    ?? handle.lugParams?.projectionMm ?? 0;
  const thickness = handle.loopParams?.thicknessMm
    ?? handle.lugParams?.thicknessMm ?? 0;

  // For lug-style handles, grip span is less meaningful
  const isLug = ['lug', 'tab-lug', 'vertical-lug', 'bail', 'bridge'].includes(handle.style);
  if (isLug) return EMPTY_RESULT;

  const innerClearance = projection - thickness;
  const rounded = Math.round(innerClearance);

  const warnings: InsightWarning[] = [];
  if (innerClearance < 25) {
    warnings.push({
      severity: 'warning',
      message: `Handle inner clearance ${rounded}mm — below 25mm, fingers won't fit comfortably`,
      shortMessage: `Grip ${rounded}mm`,
    });
  } else if (innerClearance < 35) {
    warnings.push({
      severity: 'caution',
      message: `Handle inner clearance ${rounded}mm — tight for larger hands`,
      shortMessage: `Grip ${rounded}mm`,
    });
  }

  // Cross-section comfort: 12-18mm is comfortable for most hands
  if (thickness > 0 && thickness < 8) {
    warnings.push({
      severity: 'caution',
      message: `Handle cross-section ${thickness}mm — thin handles dig into fingers under load`,
    });
  }
  if (thickness > 20) {
    warnings.push({
      severity: 'caution',
      message: `Handle cross-section ${thickness}mm — thick handles are hard to grip securely`,
    });
  }

  return {
    warnings,
    metrics: [{
      label: 'Grip span',
      value: rounded,
      unit: 'mm',
      target: { min: 35, max: 55 },
    }],
    overlays: [],
  };
}

export const gripSpan: InsightRule = {
  id: 'grip-span',
  name: 'Grip span',
  category: 'ergonomic',
  description:
    'The inner clearance of the handle loop — the space your fingers pass through. ' +
    'The average comfortable grip span is 35\u201355mm. Below 25mm, most hands won\'t ' +
    'fit at all. Handle cross-section (thickness) should be 10\u201318mm: too thin ' +
    'digs into fingers under the weight of a full mug, too thick is hard to grip.',
  compute,
  defaultEnabled: true,
};
