// ---------------------------------------------------------------------------
// Silhouette path extraction for side-by-side profile comparisons
// ---------------------------------------------------------------------------

import type { ProfilePoint } from './types';
import { catmullRomPath } from './curves';

export interface SilhouettePathData {
  /** Right-side outline path (outer wall) */
  rightPath: string;
  /** Left-side mirrored outline path */
  leftPath: string;
  /** Base connecting line from left to right at the foot */
  baseLine: { x1: number; y1: number; x2: number; y2: number };
  /** Bounding box in SVG coordinates */
  bounds: { minX: number; maxX: number; minY: number; maxY: number };
}

/**
 * Generates mirrored silhouette SVG paths from an outer wall profile.
 *
 * @param outerWall  Profile points [radius, height] from foot to rim
 * @param tx         Maps radius (mm) to SVG x coordinate
 * @param ty         Maps height (mm) to SVG y coordinate
 * @returns SVG path data for the right and left outlines + base line
 */
export function buildSilhouettePaths(
  outerWall: ProfilePoint[],
  tx: (r: number) => number,
  ty: (h: number) => number,
): SilhouettePathData {
  // Right side (positive radius)
  const rightPath = catmullRomPath(outerWall, tx, ty);

  // Left side (mirrored: negate radius)
  const mirrorTx = (r: number) => tx(-r);
  const leftPath = catmullRomPath([...outerWall].reverse(), mirrorTx, ty);

  const baseR = outerWall[0][0];
  const baseH = outerWall[0][1];

  const maxR = Math.max(...outerWall.map(([r]) => r));
  const maxH = outerWall[outerWall.length - 1][1];

  return {
    rightPath,
    leftPath,
    baseLine: { x1: tx(-baseR), y1: ty(baseH), x2: tx(baseR), y2: ty(baseH) },
    bounds: {
      minX: tx(-maxR),
      maxX: tx(maxR),
      minY: ty(maxH),
      maxY: ty(baseH),
    },
  };
}
