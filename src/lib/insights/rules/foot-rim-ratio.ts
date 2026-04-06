import type { InsightRule, InsightResult, InsightInput, InsightWarning } from '../types';
import { EMPTY_RESULT } from '../types';

function compute(input: InsightInput): InsightResult {
  const { design } = input;
  const footDia = design.foot.diameterMm;
  const rimDia = design.vessel.rimDiameterMm;
  if (rimDia <= 0) return EMPTY_RESULT;

  const ratio = footDia / rimDia;
  const pct = Math.round(ratio * 100);

  const warnings: InsightWarning[] = [];
  if (ratio < 0.4) {
    warnings.push({
      severity: 'caution',
      message: `Foot-to-rim ratio ${pct}% — below 40% may feel visually top-heavy`,
      shortMessage: `Foot/rim ${pct}%`,
    });
  }
  if (ratio > 0.6) {
    warnings.push({
      severity: 'info',
      message: `Foot-to-rim ratio ${pct}% — above 60% reads visually heavy`,
      shortMessage: `Foot/rim ${pct}%`,
    });
  }

  return {
    warnings,
    metrics: [{
      label: 'Foot/rim',
      value: pct,
      unit: '%',
      target: { min: 40, max: 60 },
    }],
    overlays: [],
  };
}

export const footRimRatio: InsightRule = {
  id: 'foot-rim-ratio',
  name: 'Foot-to-rim ratio',
  category: 'proportional',
  description:
    'The foot diameter as a percentage of the rim diameter. Traditional forms ' +
    'typically fall in the 40\u201360% range. Below 40% can feel precarious or ' +
    'top-heavy; above 60% can look squat or heavy-footed.',
  compute,
  defaultEnabled: true,
};
