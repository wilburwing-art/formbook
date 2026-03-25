'use client';

import { useCallback, useMemo } from 'react';
import type { DesignAction, Point, PotteryDesign } from '@/lib/geometry/types';
import { validateCustomPoints } from '@/lib/geometry/profiles';
import { CurveEditor } from './curve-editor';

interface CustomProfileEditorProps {
  design: PotteryDesign;
  dispatch: React.Dispatch<DesignAction>;
  width?: number;
  height?: number;
  className?: string;
}

const DEFAULT_POINTS: Point[] = [
  { x: 38, y: 0 },
  { x: 56, y: 20 },
  { x: 74, y: 40 },
  { x: 80, y: 60 },
];

export function CustomProfileEditor({
  design,
  dispatch,
  width = 400,
  height = 400,
  className,
}: CustomProfileEditorProps) {
  const points = useMemo(
    () => design.vessel.customPoints ?? DEFAULT_POINTS,
    [design.vessel.customPoints],
  );

  const handleChange = useCallback(
    (nextPoints: Point[]) => {
      dispatch({ type: 'SET_BODY', patch: { customPoints: nextPoints } });
    },
    [dispatch],
  );

  const validate = useCallback((pts: Point[]) => {
    const tuples: [number, number][] = pts.map((p) => [p.x, p.y]);
    const result = validateCustomPoints(tuples);
    if (result.valid) return { valid: true as const };
    const messages: Record<string, string> = {
      too_few_points: 'Profile requires at least 3 points.',
      self_intersecting: 'Profile height values must increase.',
      negative_wall_thickness: 'Wall thickness would go negative.',
    };
    return { valid: false as const, error: messages[result.error ?? ''] ?? 'Invalid profile.' };
  }, []);

  return (
    <CurveEditor
      points={points}
      onChange={handleChange}
      width={width}
      height={height}
      className={className}
      xLabel="radius (mm)"
      yLabel="height (mm)"
      enforceMonotonicY
      minPoints={3}
      validate={validate}
      showCaliper
      includeCenterline
    />
  );
}
