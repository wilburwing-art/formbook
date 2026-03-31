// ---------------------------------------------------------------------------
// STL export — revolve a profile into a triangle mesh
// ---------------------------------------------------------------------------

import type { ProfilePoint } from '../geometry/types';

/**
 * Generates a binary STL buffer from an outer wall profile by revolving it
 * around the Y axis. The profile is [radius, height] pairs from base to rim.
 *
 * @param profile  Outer wall points as [radius_mm, height_mm][]
 * @param segments Number of revolution steps (default 72 = 5° per step)
 * @returns        ArrayBuffer containing binary STL data
 */
export function profileToSTL(
  profile: ProfilePoint[],
  segments: number = 72,
): ArrayBuffer {
  if (profile.length < 2) throw new Error('Profile must have at least 2 points');

  // Revolution angles
  const angles: number[] = [];
  for (let i = 0; i <= segments; i++) {
    angles.push((i / segments) * Math.PI * 2);
  }

  // Convert profile point at angle to 3D coordinate
  function toXYZ(r: number, h: number, angle: number): [number, number, number] {
    return [r * Math.cos(angle), h, r * Math.sin(angle)];
  }

  // Collect triangles: each pair of adjacent profile points × each pair of adjacent angles
  // forms a quad → 2 triangles
  const triangles: Array<[[number, number, number], [number, number, number], [number, number, number]]> = [];

  // Outer wall surface
  for (let i = 0; i < profile.length - 1; i++) {
    const [r0, h0] = profile[i];
    const [r1, h1] = profile[i + 1];
    for (let j = 0; j < segments; j++) {
      const a0 = angles[j];
      const a1 = angles[j + 1];

      const p00 = toXYZ(r0, h0, a0);
      const p01 = toXYZ(r0, h0, a1);
      const p10 = toXYZ(r1, h1, a0);
      const p11 = toXYZ(r1, h1, a1);

      // Two triangles per quad (outward-facing normals)
      triangles.push([p00, p10, p11]);
      triangles.push([p00, p11, p01]);
    }
  }

  // Bottom cap (base) — fan from center to first profile ring
  const [baseR, baseH] = profile[0];
  if (baseR > 0) {
    const center: [number, number, number] = [0, baseH, 0];
    for (let j = 0; j < segments; j++) {
      const p0 = toXYZ(baseR, baseH, angles[j]);
      const p1 = toXYZ(baseR, baseH, angles[j + 1]);
      triangles.push([center, p1, p0]); // normal points down
    }
  }

  // Top cap (rim) — fan from center to last profile ring
  const [rimR, rimH] = profile[profile.length - 1];
  if (rimR > 0) {
    const center: [number, number, number] = [0, rimH, 0];
    for (let j = 0; j < segments; j++) {
      const p0 = toXYZ(rimR, rimH, angles[j]);
      const p1 = toXYZ(rimR, rimH, angles[j + 1]);
      triangles.push([center, p0, p1]); // normal points up
    }
  }

  // Build binary STL
  // Header: 80 bytes, triangle count: 4 bytes, then 50 bytes per triangle
  const numTriangles = triangles.length;
  const bufferSize = 80 + 4 + numTriangles * 50;
  const buffer = new ArrayBuffer(bufferSize);
  const view = new DataView(buffer);

  // Header (80 bytes, zeros)
  // Triangle count
  view.setUint32(80, numTriangles, true);

  let offset = 84;
  for (const [a, b, c] of triangles) {
    // Compute face normal
    const u: [number, number, number] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v: [number, number, number] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const nx = u[1] * v[2] - u[2] * v[1];
    const ny = u[2] * v[0] - u[0] * v[2];
    const nz = u[0] * v[1] - u[1] * v[0];
    const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;

    // Normal
    view.setFloat32(offset, nx / len, true); offset += 4;
    view.setFloat32(offset, ny / len, true); offset += 4;
    view.setFloat32(offset, nz / len, true); offset += 4;
    // Vertex A
    view.setFloat32(offset, a[0], true); offset += 4;
    view.setFloat32(offset, a[1], true); offset += 4;
    view.setFloat32(offset, a[2], true); offset += 4;
    // Vertex B
    view.setFloat32(offset, b[0], true); offset += 4;
    view.setFloat32(offset, b[1], true); offset += 4;
    view.setFloat32(offset, b[2], true); offset += 4;
    // Vertex C
    view.setFloat32(offset, c[0], true); offset += 4;
    view.setFloat32(offset, c[1], true); offset += 4;
    view.setFloat32(offset, c[2], true); offset += 4;
    // Attribute byte count
    view.setUint16(offset, 0, true); offset += 2;
  }

  return buffer;
}
