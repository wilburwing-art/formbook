// ---------------------------------------------------------------------------
// Form Insights — Type definitions
// ---------------------------------------------------------------------------

import type {
  PotteryDesign,
  AssemblyResult,
  VolumeResult,
  ProfilePoint,
} from '@/lib/geometry/types';

// ---- Severity & categories ------------------------------------------------

export type InsightSeverity = 'info' | 'caution' | 'warning';

export type InsightCategory = 'proportional' | 'ergonomic' | 'structural' | 'fit';

// ---- Output types ---------------------------------------------------------

export interface InsightWarning {
  severity: InsightSeverity;
  message: string;
  shortMessage?: string;
}

export interface InsightMetric {
  label: string;
  value: number;
  unit: string;
  target?: { min: number; max: number };
}

export type OverlayStrokeLevel = 'structural' | 'construction' | 'annotation';

export interface InsightOverlay {
  key: string;
  strokeLevel: OverlayStrokeLevel;
  render: (
    tx: (r: number) => number,
    ty: (h: number) => number,
  ) => React.ReactNode;
}

export interface InsightResult {
  warnings: InsightWarning[];
  metrics: InsightMetric[];
  overlays: InsightOverlay[];
}

export const EMPTY_RESULT: InsightResult = {
  warnings: [],
  metrics: [],
  overlays: [],
};

// ---- Input bundle ---------------------------------------------------------

export interface InsightInput {
  design: PotteryDesign;
  assembly: AssemblyResult;
  volumes: VolumeResult;
  outerWall: ProfilePoint[];
  innerWall: ProfilePoint[];
  fillLevel: number;
}

// ---- Rule definition ------------------------------------------------------

export interface InsightRule {
  id: string;
  name: string;
  category: InsightCategory;
  /** Educational content shown in the info disclosure. */
  description: string;
  compute: (input: InsightInput) => InsightResult;
  defaultEnabled: boolean;
  /** Form profile keys where this rule auto-enables. If empty, uses defaultEnabled. */
  defaultForForms?: string[];
}
