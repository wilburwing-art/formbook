'use client';

import { createContext, useContext } from 'react';
import type { AggregatedInsights } from './compute-insights';
import type { InsightRule } from './types';

export interface InsightsContextValue {
  insights: AggregatedInsights;
  enabledRuleIds: Set<string>;
  toggleRule: (ruleId: string) => void;
  rules: InsightRule[];
  fillLevel: number;
  setFillLevel: (v: number) => void;
}

const EMPTY: AggregatedInsights = {
  results: new Map(),
  allWarnings: [],
  allMetrics: [],
  allOverlays: [],
};

export const InsightsContext = createContext<InsightsContextValue>({
  insights: EMPTY,
  enabledRuleIds: new Set(),
  toggleRule: () => {},
  rules: [],
  fillLevel: 0.75,
  setFillLevel: () => {},
});

export function useInsights(): InsightsContextValue {
  return useContext(InsightsContext);
}
