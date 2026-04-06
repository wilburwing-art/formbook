import type { InsightRule, InsightResult, InsightInput, InsightWarning } from '../types';
import { EMPTY_RESULT } from '../types';

function compute(input: InsightInput): InsightResult {
  const { outerWall, design } = input;
  if (outerWall.length < 3) return EMPTY_RESULT;

  const wtProfile = design.vessel.wallThicknessProfile;
  if (!wtProfile || wtProfile.length < 2) {
    // Uniform wall — no uniformity issue possible
    return {
      warnings: [],
      metrics: [{
        label: 'Wall ratio',
        value: 1.0,
        unit: ':1',
        target: { min: 1.0, max: 1.5 },
      }],
      overlays: [],
    };
  }

  let minT = Infinity;
  let maxT = 0;
  for (const [, t] of wtProfile) {
    if (t > 0) {
      minT = Math.min(minT, t);
      maxT = Math.max(maxT, t);
    }
  }

  if (minT <= 0 || !isFinite(minT)) return EMPTY_RESULT;

  const ratio = Math.round((maxT / minT) * 100) / 100;

  const warnings: InsightWarning[] = [];
  if (ratio > 1.5) {
    warnings.push({
      severity: 'warning',
      message: `Wall thickness ratio ${ratio}:1 — above 1.5:1 risks cracking from differential drying stress`,
      shortMessage: `Wall ratio ${ratio}:1`,
    });
  } else if (ratio > 1.3) {
    warnings.push({
      severity: 'caution',
      message: `Wall thickness ratio ${ratio}:1 — approaching 1.5:1 limit for even drying`,
      shortMessage: `Wall ratio ${ratio}:1`,
    });
  }

  return {
    warnings,
    metrics: [{
      label: 'Wall ratio',
      value: ratio,
      unit: ':1',
      target: { min: 1.0, max: 1.5 },
    }],
    overlays: [],
  };
}

export const wallUniformity: InsightRule = {
  id: 'wall-uniformity',
  name: 'Wall thickness uniformity',
  category: 'structural',
  description:
    'The ratio of thickest to thinnest wall section. Uneven thickness causes ' +
    'differential drying stress — the thin sections shrink faster than thick ones, ' +
    'creating tension that can crack the piece. A ratio below 1.5:1 is the target.',
  compute,
  defaultEnabled: true,
};
