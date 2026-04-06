'use client';

import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { InfoDisclosure } from '@/components/ui/info-disclosure';
import { useInsights } from '@/lib/insights/insights-context';
import type { InsightCategory, InsightSeverity } from '@/lib/insights/types';

const CATEGORY_ORDER: InsightCategory[] = ['proportional', 'ergonomic', 'structural', 'fit'];

const CATEGORY_LABELS: Record<InsightCategory, string> = {
  proportional: 'Proportional',
  ergonomic: 'Ergonomic',
  structural: 'Structural',
  fit: 'Fit',
};

const SEVERITY_STYLES: Record<InsightSeverity, string> = {
  info: 'text-[var(--text-secondary)]',
  caution: 'text-amber-600 dark:text-amber-400',
  warning: 'text-red-600 dark:text-red-400',
};

export function InsightsPanel() {
  const { rules, enabledRuleIds, toggleRule, insights, fillLevel, setFillLevel } = useInsights();

  const rulesByCategory = new Map<InsightCategory, typeof rules>();
  for (const cat of CATEGORY_ORDER) {
    rulesByCategory.set(cat, rules.filter(r => r.category === cat));
  }

  return (
    <section className="flex flex-col gap-4">
      <h3 className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-secondary)]">
        Form Insights
      </h3>

      <Slider
        label="Fill level"
        value={fillLevel}
        min={0}
        max={1}
        step={0.05}
        unit="%"
        formatValue={(v) => `${Math.round(v * 100)}%`}
        onChange={setFillLevel}
      />

      {CATEGORY_ORDER.map(cat => {
        const catRules = rulesByCategory.get(cat);
        if (!catRules || catRules.length === 0) return null;

        return (
          <div key={cat} className="flex flex-col gap-2">
            <span className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-secondary)] tracking-wide">
              {CATEGORY_LABELS[cat]}
            </span>
            {catRules.map(rule => {
              const enabled = enabledRuleIds.has(rule.id);
              const result = insights.results.get(rule.id);
              const metrics = result?.metrics ?? [];
              const warnings = result?.warnings ?? [];

              return (
                <div key={rule.id} className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      label={rule.name}
                      checked={enabled}
                      onChange={() => toggleRule(rule.id)}
                    />
                    {metrics.length > 0 && enabled && (
                      <span className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] ml-auto whitespace-nowrap">
                        {metrics.map(m => `${m.value}${m.unit}`).join(' · ')}
                      </span>
                    )}
                  </div>
                  {enabled && warnings.length > 0 && (
                    <div className="flex flex-col gap-0.5 pl-5">
                      {warnings.map((w, i) => (
                        <span
                          key={i}
                          className={`text-[10px] font-[family-name:var(--font-ibm-plex-mono)] leading-tight ${SEVERITY_STYLES[w.severity]}`}
                        >
                          {w.message}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="pl-5">
                    <InfoDisclosure>
                      <p className="whitespace-pre-line">{rule.description}</p>
                    </InfoDisclosure>
                  </div>
                </div>
              );
            })}
          </div>
        );
      })}
    </section>
  );
}
