import React from 'react';
import type { InsightRule, InsightResult, InsightInput, InsightOverlay } from '../types';
import { EMPTY_RESULT } from '../types';

const INK = 'var(--ink)';
const FONT_FAMILY = "'IBM Plex Mono', monospace";

const RATIOS: { name: string; value: number }[] = [
  { name: '\u03C6 (golden)', value: 1.618 },
  { name: '\u221A2', value: 1.414 },
  { name: '\u221A3', value: 1.732 },
  { name: '1:1 (square)', value: 1.0 },
  { name: '2:1', value: 2.0 },
];

function compute(input: InsightInput): InsightResult {
  const { outerWall } = input;
  if (outerWall.length < 3) return EMPTY_RESULT;

  const topH = outerWall[outerWall.length - 1][1];
  const baseH = outerWall[0][1];
  const height = topH - baseH;
  if (height <= 0) return EMPTY_RESULT;

  // Max diameter (width)
  let maxR = 0;
  for (const [r] of outerWall) {
    if (r > maxR) maxR = r;
  }
  const width = maxR * 2;
  if (width <= 0) return EMPTY_RESULT;

  // Actual ratio (always >= 1, taller dimension / shorter dimension)
  const rawRatio = height / width;
  const normalizedRatio = rawRatio >= 1 ? rawRatio : 1 / rawRatio;
  const orientation = rawRatio >= 1 ? 'tall' : 'wide';

  // Find closest named ratio
  let bestMatch = RATIOS[0];
  let bestDist = Infinity;
  for (const r of RATIOS) {
    const dist = Math.abs(normalizedRatio - r.value);
    if (dist < bestDist) {
      bestDist = dist;
      bestMatch = r;
    }
  }

  const deviation = Math.round(bestDist / bestMatch.value * 100);
  const ratioDisplay = normalizedRatio.toFixed(2);

  // Overlay: rectangle showing the closest named ratio
  const targetWidth = orientation === 'tall'
    ? width
    : height / bestMatch.value;
  const targetHeight = orientation === 'tall'
    ? width * bestMatch.value
    : height;

  const overlays: InsightOverlay[] = [
    {
      key: 'golden-ratio-rect',
      strokeLevel: 'construction',
      render: (tx, ty) => {
        const halfW = targetWidth / 2;
        return React.createElement(React.Fragment, { key: 'golden-ratio-group' },
          React.createElement('rect', {
            key: 'golden-rect',
            x: tx(0),
            y: ty(baseH + targetHeight),
            width: tx(halfW) - tx(0),
            height: ty(baseH) - ty(baseH + targetHeight),
            fill: 'none',
            stroke: INK,
            strokeWidth: 0.3,
            strokeDasharray: '3 3',
            opacity: 0.25,
          }),
          React.createElement('text', {
            key: 'golden-label',
            x: tx(halfW) + 4,
            y: ty(baseH + targetHeight) + 10,
            fontFamily: FONT_FAMILY,
            fontSize: 7,
            fill: INK,
            opacity: 0.4,
          }, bestMatch.name),
        );
      },
    },
  ];

  return {
    warnings: [],
    metrics: [{
      label: 'H:W ratio',
      value: parseFloat(ratioDisplay),
      unit: `:1 (${orientation})`,
    }],
    overlays,
  };
}

export const goldenRatio: InsightRule = {
  id: 'golden-ratio',
  name: 'Proportional analysis',
  category: 'proportional',
  description:
    'Compares the vessel\'s height-to-width ratio against classical proportional ' +
    'systems: the golden ratio (1:1.618), root-2 (1:1.414), root-3 (1:1.732), and ' +
    'simple ratios (1:1, 2:1). The overlay shows a guide rectangle for the closest ' +
    'match. Michael Simon, Warren MacKenzie, and many classical forms follow these ' +
    'proportions closely.',
  compute,
  defaultEnabled: false,
};
