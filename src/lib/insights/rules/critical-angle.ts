import React from 'react';
import type { InsightRule, InsightResult, InsightInput, InsightWarning, InsightOverlay } from '../types';
import { EMPTY_RESULT } from '../types';

const CRITICAL_DEG = 60;
const INK = 'var(--ink)';

function compute(input: InsightInput): InsightResult {
  const { outerWall } = input;
  if (outerWall.length < 3) return EMPTY_RESULT;

  const warnings: InsightWarning[] = [];
  const criticalSegments: Array<{ r1: number; h1: number; r2: number; h2: number; angle: number }> = [];

  for (let i = 1; i < outerWall.length; i++) {
    const [r1, h1] = outerWall[i - 1];
    const [r2, h2] = outerWall[i];
    const dh = h2 - h1;
    const dr = r2 - r1;
    if (Math.abs(dh) < 0.01) continue;

    // Angle from vertical: atan(|dr| / |dh|)
    const angleDeg = Math.atan2(Math.abs(dr), Math.abs(dh)) * 180 / Math.PI;

    if (angleDeg > CRITICAL_DEG) {
      criticalSegments.push({ r1, h1, r2, h2, angle: Math.round(angleDeg) });
    }
  }

  if (criticalSegments.length > 0) {
    const maxAngle = Math.max(...criticalSegments.map(s => s.angle));
    warnings.push({
      severity: 'warning',
      message: `Wall angle reaches ${maxAngle}\u00B0 from vertical — above ${CRITICAL_DEG}\u00B0 risks slumping during firing`,
      shortMessage: `Wall ${maxAngle}\u00B0`,
    });
  }

  // Overlay: highlight critical segments
  const overlays: InsightOverlay[] = criticalSegments.map((seg, i) => ({
    key: `critical-angle-${i}`,
    strokeLevel: 'structural' as const,
    render: (tx: (r: number) => number, ty: (h: number) => number) =>
      React.createElement('line', {
        key: `critical-angle-${i}`,
        x1: tx(seg.r1), y1: ty(seg.h1),
        x2: tx(seg.r2), y2: ty(seg.h2),
        stroke: 'var(--ink-light)',
        strokeWidth: 2.5,
        opacity: 0.4,
        strokeLinecap: 'round',
      }),
  }));

  return {
    warnings,
    metrics: criticalSegments.length > 0
      ? [{
          label: 'Max wall angle',
          value: Math.max(...criticalSegments.map(s => s.angle)),
          unit: '\u00B0',
          target: { min: 0, max: CRITICAL_DEG },
        }]
      : [],
    overlays,
  };
}

export const criticalAngle: InsightRule = {
  id: 'critical-angle',
  name: 'S-curve stability',
  category: 'structural',
  description:
    'Forms with concave sections (S-curves, waists) are prone to slumping ' +
    'during firing. When the wall angle exceeds ~60\u00B0 from vertical, the ' +
    'form may need support or risk collapsing. Critical segments are highlighted ' +
    'in the cross-section.',
  compute,
  defaultEnabled: true,
};
