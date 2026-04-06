// ---------------------------------------------------------------------------
// Form Insights — Orchestrator
// ---------------------------------------------------------------------------

import type {
  InsightInput,
  InsightResult,
  InsightRule,
  InsightWarning,
  InsightMetric,
  InsightOverlay,
} from './types';

export interface AggregatedInsights {
  results: Map<string, InsightResult>;
  allWarnings: Array<{ ruleId: string; ruleName: string } & InsightWarning>;
  allMetrics: Array<{ ruleId: string; ruleName: string } & InsightMetric>;
  allOverlays: InsightOverlay[];
}

const EMPTY_INSIGHTS: AggregatedInsights = {
  results: new Map(),
  allWarnings: [],
  allMetrics: [],
  allOverlays: [],
};

export function computeAllInsights(
  input: InsightInput | null,
  enabledRuleIds: Set<string>,
  rules: InsightRule[],
): AggregatedInsights {
  if (!input) return EMPTY_INSIGHTS;

  const results = new Map<string, InsightResult>();
  const allWarnings: AggregatedInsights['allWarnings'] = [];
  const allMetrics: AggregatedInsights['allMetrics'] = [];
  const allOverlays: InsightOverlay[] = [];

  for (const rule of rules) {
    if (!enabledRuleIds.has(rule.id)) continue;

    let result: InsightResult;
    try {
      result = rule.compute(input);
    } catch {
      continue; // skip rules that fail on degenerate geometry
    }

    results.set(rule.id, result);

    for (const w of result.warnings) {
      allWarnings.push({ ruleId: rule.id, ruleName: rule.name, ...w });
    }
    for (const m of result.metrics) {
      allMetrics.push({ ruleId: rule.id, ruleName: rule.name, ...m });
    }
    allOverlays.push(...result.overlays);
  }

  return { results, allWarnings, allMetrics, allOverlays };
}
