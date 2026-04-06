import React from 'react';
import type { InsightRule, InsightResult, InsightInput, InsightOverlay } from '../types';
import { computeBalance } from '@/lib/geometry/balance';
import { computeFilledCG } from '@/lib/geometry/volumes';

const INK = 'var(--ink)';
const FONT_FAMILY = "'IBM Plex Mono', monospace";

function compute(input: InsightInput): InsightResult {
  const { design, volumes, innerWall, fillLevel } = input;

  const filledCgMm = innerWall.length >= 2
    ? computeFilledCG(
        volumes.cgHeightMm,
        volumes.wallCm3 * 1000,
        design.clayBody.density,
        innerWall,
        fillLevel,
      )
    : volumes.cgHeightMm;

  const suggestion = computeBalance(design, volumes.cgHeightMm, filledCgMm);
  if (!suggestion) return { warnings: [], metrics: [], overlays: [] };

  const { cgPoint, leverLine, perpendicularLine } = suggestion.visualization;

  const overlays: InsightOverlay[] = [
    // CG dot
    {
      key: 'balance-cg-dot',
      strokeLevel: 'construction',
      render: (tx, ty) => React.createElement('circle', {
        key: 'balance-cg-dot',
        cx: tx(cgPoint.x),
        cy: ty(cgPoint.y),
        r: 3,
        fill: INK,
        stroke: 'none',
        opacity: 0.6,
      }),
    },
    // CG label
    {
      key: 'balance-cg-label',
      strokeLevel: 'construction',
      render: (tx, ty) => React.createElement('text', {
        key: 'balance-cg-label',
        x: tx(cgPoint.x) + 6,
        y: ty(cgPoint.y) + 3,
        fontFamily: FONT_FAMILY,
        fontSize: 8,
        fill: INK,
        opacity: 0.5,
      }, 'CG'),
    },
    // Lever line
    {
      key: 'balance-lever',
      strokeLevel: 'construction',
      render: (tx, ty) => React.createElement('line', {
        key: 'balance-lever',
        x1: tx(leverLine.from.x),
        y1: ty(leverLine.from.y),
        x2: tx(leverLine.to.x),
        y2: ty(leverLine.to.y),
        stroke: INK,
        strokeWidth: 0.4,
        strokeDasharray: '6 3',
        opacity: 0.5,
      }),
    },
    // Perpendicular line
    {
      key: 'balance-perp',
      strokeLevel: 'construction',
      render: (tx, ty) => React.createElement('line', {
        key: 'balance-perp',
        x1: tx(perpendicularLine.from.x),
        y1: ty(perpendicularLine.from.y),
        x2: tx(perpendicularLine.to.x),
        y2: ty(perpendicularLine.to.y),
        stroke: INK,
        strokeWidth: 0.4,
        strokeDasharray: '6 3',
        opacity: 0.5,
      }),
    },
    // 90° arc at CG
    {
      key: 'balance-arc',
      strokeLevel: 'construction',
      render: (tx, ty) => {
        const arcR = 8;
        const lDx = tx(leverLine.to.x) - tx(leverLine.from.x);
        const lDy = ty(leverLine.to.y) - ty(leverLine.from.y);
        const lLen = Math.sqrt(lDx * lDx + lDy * lDy);
        if (lLen < 0.1) return null;

        const lNx = lDx / lLen;
        const lNy = lDy / lLen;
        const pNx = -lNy;
        const pNy = lNx;
        const perpSvgX = pNx;
        const finalPNx = perpSvgX > 0 ? pNx : -pNx;
        const finalPNy = perpSvgX > 0 ? pNy : -pNy;

        const cgSvgX = tx(cgPoint.x);
        const cgSvgY = ty(cgPoint.y);
        const arcStart = { x: cgSvgX + lNx * arcR, y: cgSvgY + lNy * arcR };
        const arcEnd = { x: cgSvgX + finalPNx * arcR, y: cgSvgY + finalPNy * arcR };
        const labelX = cgSvgX + (lNx + finalPNx) * (arcR + 6);
        const labelY = cgSvgY + (lNy + finalPNy) * (arcR + 6);

        return React.createElement(React.Fragment, { key: 'balance-arc-group' },
          React.createElement('path', {
            key: 'balance-arc',
            d: `M ${arcStart.x} ${arcStart.y} A ${arcR} ${arcR} 0 0 1 ${arcEnd.x} ${arcEnd.y}`,
            fill: 'none',
            stroke: INK,
            strokeWidth: 0.4,
            opacity: 0.5,
          }),
          React.createElement('text', {
            key: 'balance-arc-label',
            x: labelX,
            y: labelY,
            fontFamily: FONT_FAMILY,
            fontSize: 7,
            fill: INK,
            opacity: 0.4,
            textAnchor: 'middle',
          }, '90\u00B0'),
        );
      },
    },
  ];

  return {
    warnings: [],
    metrics: [
      {
        label: 'CG height',
        value: Math.round(filledCgMm * 10) / 10,
        unit: 'mm',
      },
    ],
    overlays,
  };
}

export const balance: InsightRule = {
  id: 'balance',
  name: 'Center of gravity',
  category: 'ergonomic',
  description:
    'Robin Hopper\'s center-of-gravity rule (from Functional Pottery): ' +
    'Draw a line from the handle grip center through the vessel\'s center of gravity. ' +
    'The spout should exit perpendicular to this line for efficient leverage and easy pouring. ' +
    'The CG is computed from clay mass plus liquid fill at the set fill level, since the rule ' +
    'addresses the pouring use case. The handle\'s own mass shifts the CG slightly off the ' +
    'centerline toward the handle side.',
  compute,
  defaultEnabled: false,
  defaultForForms: ['teapot', 'pitcher', 'ewer', 'coffee-pot'],
};
