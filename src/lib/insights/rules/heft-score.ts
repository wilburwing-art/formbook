import type { InsightRule, InsightResult, InsightInput, InsightWarning } from '../types';
import { EMPTY_RESULT } from '../types';

// Target heft ranges (g per 100ml) by general form category.
// A lower score means the pot feels lighter for its capacity.
const FORM_TARGETS: Record<string, { min: number; max: number; label: string }> = {
  mug:    { min: 40, max: 65, label: 'mug' },
  cup:    { min: 30, max: 55, label: 'cup' },
  bowl:   { min: 50, max: 80, label: 'bowl' },
  vase:   { min: 60, max: 100, label: 'vase' },
  default: { min: 40, max: 80, label: 'general' },
};

function classifyForm(profileKey: string): string {
  const key = profileKey.toLowerCase();
  if (key.includes('mug') || key.includes('tumbler') || key.includes('yunomi')) return 'mug';
  if (key.includes('cup') || key.includes('guinomi') || key.includes('chawan')) return 'cup';
  if (key.includes('bowl') || key.includes('cereal') || key.includes('ramen')) return 'bowl';
  if (key.includes('vase') || key.includes('bottle') || key.includes('jar')) return 'vase';
  return 'default';
}

function compute(input: InsightInput): InsightResult {
  const { design, volumes } = input;
  if (volumes.interiorMl <= 0) return EMPTY_RESULT;

  const heft = volumes.clayWeightG / (volumes.interiorMl / 100);
  const rounded = Math.round(heft * 10) / 10;

  const formType = classifyForm(design.vessel.profileKey);
  const target = FORM_TARGETS[formType] ?? FORM_TARGETS.default;

  const warnings: InsightWarning[] = [];
  if (heft > target.max) {
    warnings.push({
      severity: 'caution',
      message: `Heft ${rounded} g/100ml — above ${target.max} for a ${target.label}, walls may be thick`,
      shortMessage: `Heavy: ${rounded} g/100ml`,
    });
  }
  if (heft < target.min) {
    warnings.push({
      severity: 'caution',
      message: `Heft ${rounded} g/100ml — below ${target.min} for a ${target.label}, walls may be thin`,
      shortMessage: `Light: ${rounded} g/100ml`,
    });
  }

  return {
    warnings,
    metrics: [{
      label: 'Heft',
      value: rounded,
      unit: 'g/100ml',
      target,
    }],
    overlays: [],
  };
}

export const heftScore: InsightRule = {
  id: 'heft-score',
  name: 'Heft score',
  category: 'ergonomic',
  description:
    'Clay weight relative to interior volume (grams per 100ml). A good pot ' +
    'feels light for its capacity. Typical targets: mugs 40\u201365, cups 30\u201355, ' +
    'bowls 50\u201380, vases 60\u2013100. Above the range suggests thick walls; below ' +
    'suggests thin walls that may not survive firing.',
  compute,
  defaultEnabled: true,
};
