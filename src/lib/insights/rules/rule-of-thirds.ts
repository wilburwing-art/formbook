import React from 'react';
import type { InsightRule, InsightResult, InsightInput, InsightOverlay } from '../types';
import { EMPTY_RESULT } from '../types';

const INK = 'var(--ink)';

function compute(input: InsightInput): InsightResult {
  const { outerWall } = input;
  if (outerWall.length < 3) return EMPTY_RESULT;

  const topH = outerWall[outerWall.length - 1][1];
  const baseH = outerWall[0][1];
  const height = topH - baseH;
  if (height <= 0) return EMPTY_RESULT;

  // Find belly: point of maximum radius
  let bellyR = 0;
  let bellyH = 0;
  for (const [r, h] of outerWall) {
    if (r > bellyR) {
      bellyR = r;
      bellyH = h;
    }
  }

  const bellyFrac = (bellyH - baseH) / height;
  const bellyPct = Math.round(bellyFrac * 100);

  // Closest third
  const lowerThird = 1 / 3;
  const upperThird = 2 / 3;
  const distLower = Math.abs(bellyFrac - lowerThird);
  const distUpper = Math.abs(bellyFrac - upperThird);
  const nearestThird = distLower < distUpper ? lowerThird : upperThird;
  const thirdLabel = nearestThird === lowerThird ? 'lower third' : 'upper third';
  const deviation = Math.round(Math.abs(bellyFrac - nearestThird) * 100);

  const thirdLineH1 = baseH + height * lowerThird;
  const thirdLineH2 = baseH + height * upperThird;

  // Max radius for extending overlay lines
  let maxR = 0;
  for (const [r] of outerWall) {
    if (r > maxR) maxR = r;
  }

  const overlays: InsightOverlay[] = [
    // Lower third line
    {
      key: 'thirds-lower',
      strokeLevel: 'construction',
      render: (tx, ty) => React.createElement('line', {
        key: 'thirds-lower',
        x1: tx(0), y1: ty(thirdLineH1),
        x2: tx(maxR * 1.1), y2: ty(thirdLineH1),
        stroke: INK, strokeWidth: 0.3, strokeDasharray: '2 4', opacity: 0.3,
      }),
    },
    // Upper third line
    {
      key: 'thirds-upper',
      strokeLevel: 'construction',
      render: (tx, ty) => React.createElement('line', {
        key: 'thirds-upper',
        x1: tx(0), y1: ty(thirdLineH2),
        x2: tx(maxR * 1.1), y2: ty(thirdLineH2),
        stroke: INK, strokeWidth: 0.3, strokeDasharray: '2 4', opacity: 0.3,
      }),
    },
    // Belly marker
    {
      key: 'thirds-belly',
      strokeLevel: 'annotation',
      render: (tx, ty) => React.createElement('circle', {
        key: 'thirds-belly',
        cx: tx(bellyR), cy: ty(bellyH), r: 2.5,
        fill: 'none', stroke: INK, strokeWidth: 0.3, opacity: 0.5,
      }),
    },
  ];

  return {
    warnings: [],
    metrics: [{
      label: 'Belly',
      value: bellyPct,
      unit: '% height',
    }],
    overlays,
  };
}

export const ruleOfThirds: InsightRule = {
  id: 'rule-of-thirds',
  name: 'Belly placement',
  category: 'proportional',
  description:
    'The widest point of a vessel (the belly) relative to the total height. ' +
    'Classical forms place the belly at 1/3 (grounded, stable — yunomi, rice bowl) ' +
    'or 2/3 (dynamic, upward energy — vase, bottle). The overlay shows both third ' +
    'lines and marks the belly position.',
  compute,
  defaultEnabled: false,
};
