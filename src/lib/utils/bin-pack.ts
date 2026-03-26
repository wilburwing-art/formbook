/**
 * Simple shelf bin-packing algorithm with rotation support.
 * Places rectangles into a container, minimizing wasted space.
 * Each rect can be slightly rotated for a sketchbook feel.
 */

export interface PackRect {
  id: string;
  w: number;
  h: number;
}

export interface PackedRect {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number; // degrees
}

/**
 * Pack rectangles into a container of given width.
 * Returns positioned rects and the total height used.
 */
export function packRects(
  rects: PackRect[],
  containerWidth: number,
  gap: number = 4,
): { packed: PackedRect[]; totalHeight: number } {
  // Sort by height descending for better packing
  const sorted = [...rects].sort((a, b) => b.h - a.h);

  const packed: PackedRect[] = [];
  const shelves: { y: number; height: number; xCursor: number }[] = [];

  for (const rect of sorted) {
    // Assign a subtle rotation (-8 to 8 degrees)
    const rotation = (hashCode(rect.id) % 17) - 8;
    // Account for rotation in bounding box
    const rad = Math.abs(rotation * Math.PI / 180);
    const bboxW = rect.w * Math.cos(rad) + rect.h * Math.sin(rad) + gap;
    const bboxH = rect.w * Math.sin(rad) + rect.h * Math.cos(rad) + gap;

    // Try to fit on an existing shelf
    let placed = false;
    for (const shelf of shelves) {
      if (shelf.xCursor + bboxW <= containerWidth && bboxH <= shelf.height + gap * 2) {
        packed.push({
          id: rect.id,
          x: shelf.xCursor + gap / 2,
          y: shelf.y + gap / 2,
          w: rect.w,
          h: rect.h,
          rotation,
        });
        shelf.xCursor += bboxW;
        placed = true;
        break;
      }
    }

    if (!placed) {
      // Start a new shelf
      const shelfY = shelves.length > 0
        ? shelves[shelves.length - 1].y + shelves[shelves.length - 1].height
        : 0;

      shelves.push({
        y: shelfY,
        height: bboxH,
        xCursor: bboxW,
      });

      packed.push({
        id: rect.id,
        x: gap / 2,
        y: shelfY + gap / 2,
        w: rect.w,
        h: rect.h,
        rotation,
      });
    }
  }

  const totalHeight = shelves.length > 0
    ? shelves[shelves.length - 1].y + shelves[shelves.length - 1].height + gap
    : 0;

  return { packed, totalHeight };
}

/** Deterministic hash for consistent rotation per entry */
function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}
