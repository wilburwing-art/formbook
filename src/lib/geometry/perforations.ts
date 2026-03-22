import type { PerforationConfig, ProfilePoint } from './types';

export interface PerforationHole {
  /** Radius position on the vessel wall (mm from center). */
  r: number;
  /** Height position on the vessel wall (mm from base). */
  y: number;
  /** Hole diameter in mm. */
  diameterMm: number;
}

/**
 * Generate hole positions for a perforated vessel body (berry bowl, colander).
 *
 * Holes are placed within the height band defined by config.startHeightNorm
 * and config.endHeightNorm, at the wall centerline radius.
 *
 * @param outerWall - Outer wall profile as [radius, height] tuples
 * @param config - Perforation pattern configuration
 * @param wallThickness - Vessel wall thickness in mm (holes at wall centerline)
 * @returns Array of hole positions
 */
export function generatePerforations(
  outerWall: ProfilePoint[],
  config: PerforationConfig,
  wallThickness: number,
): PerforationHole[] {
  if (outerWall.length < 2) return [];
  if (config.holeDiameterMm <= 0 || config.spacingMm <= 0) return [];

  const topY = outerWall[outerWall.length - 1][1];
  const bottomY = outerWall[0][1];
  const totalH = topY - bottomY;
  if (totalH <= 0) return [];

  const startY = bottomY + config.startHeightNorm * totalH;
  const endY = bottomY + config.endHeightNorm * totalH;
  if (endY <= startY) return [];

  const holes: PerforationHole[] = [];
  const spacing = config.spacingMm;
  const holeDia = config.holeDiameterMm;
  const halfWall = wallThickness / 2;

  // Interpolate outer wall radius at a given height
  function getOuterR(targetY: number): number {
    if (outerWall.length === 0) return 0;
    if (targetY <= outerWall[0][1]) return outerWall[0][0];
    if (targetY >= outerWall[outerWall.length - 1][1]) return outerWall[outerWall.length - 1][0];

    for (let i = 1; i < outerWall.length; i++) {
      if (outerWall[i][1] >= targetY) {
        const t = (targetY - outerWall[i - 1][1]) / (outerWall[i][1] - outerWall[i - 1][1]);
        return outerWall[i - 1][0] + t * (outerWall[i][0] - outerWall[i - 1][0]);
      }
    }
    return outerWall[outerWall.length - 1][0];
  }

  if (config.pattern === 'grid') {
    // Rows spaced vertically, holes spaced along each row
    const rowSpacing = spacing + holeDia;
    let y = startY + spacing / 2;
    let rowIdx = 0;

    while (y + holeDia / 2 <= endY) {
      const outerR = getOuterR(y);
      const centerR = outerR - halfWall;
      if (centerR > holeDia) {
        // Arc length at this radius for hole spacing
        const circumference = 2 * Math.PI * centerR;
        const holeCount = Math.floor(circumference / (spacing + holeDia));
        // Offset every other row by half spacing for a staggered grid
        const offset = rowIdx % 2 === 1 ? 0.5 : 0;

        for (let h = 0; h < holeCount; h++) {
          holes.push({
            r: centerR,
            y,
            diameterMm: holeDia,
          });
          // Store just the representative position — renderers will handle angular distribution
          void offset; // Angular offset used by renderer, not stored per-hole
        }
      }
      y += rowSpacing;
      rowIdx++;
    }
  } else if (config.pattern === 'radial') {
    // Concentric rings from startY to endY
    const ringSpacing = spacing + holeDia;
    let y = startY + spacing / 2;

    while (y + holeDia / 2 <= endY) {
      const outerR = getOuterR(y);
      const centerR = outerR - halfWall;
      if (centerR > holeDia) {
        const circumference = 2 * Math.PI * centerR;
        const holeCount = Math.max(Math.floor(circumference / (spacing + holeDia)), 4);

        for (let h = 0; h < holeCount; h++) {
          holes.push({ r: centerR, y, diameterMm: holeDia });
        }
      }
      y += ringSpacing;
    }
  } else {
    // Random pattern — pseudorandom placement within bounds
    const area = (endY - startY) * Math.PI * 2 * 50; // rough area estimate
    const holeArea = Math.PI * (holeDia / 2) ** 2;
    const maxHoles = Math.floor(area / (holeArea * 4)); // ~25% fill
    const count = Math.min(maxHoles, 200);

    // Simple deterministic seed for consistency
    let seed = 12345;
    function rng(): number {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }

    for (let i = 0; i < count; i++) {
      const y = startY + rng() * (endY - startY);
      const outerR = getOuterR(y);
      const centerR = outerR - halfWall;
      if (centerR > holeDia) {
        holes.push({ r: centerR, y, diameterMm: holeDia });
      }
    }
  }

  return holes;
}
