import type { InsightRule } from './types';
import { balance } from './rules/balance';
import { footRimRatio } from './rules/foot-rim-ratio';
import { heftScore } from './rules/heft-score';
import { wallUniformity } from './rules/wall-uniformity';
import { lidClearance } from './rules/lid-clearance';
import { ruleOfThirds } from './rules/rule-of-thirds';
import { goldenRatio } from './rules/golden-ratio';
import { gripSpan } from './rules/grip-span';
import { criticalAngle } from './rules/critical-angle';

export const INSIGHT_RULES: InsightRule[] = [
  // Proportional
  goldenRatio,
  ruleOfThirds,
  footRimRatio,
  // Ergonomic
  heftScore,
  gripSpan,
  balance,
  // Structural
  wallUniformity,
  criticalAngle,
  // Fit
  lidClearance,
];
