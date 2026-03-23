'use client';

import { Checkbox } from '@/components/ui/checkbox';
import {
  FIRING_SCHEDULES,
  FIRING_CATEGORY_LABELS,
  type FiringCategory,
} from '@/lib/geometry/firing-schedules';
import type { PotteryDesign, DesignAction } from '@/lib/geometry/types';

interface PanelProps {
  design: PotteryDesign;
  dispatch: React.Dispatch<DesignAction>;
}

// Build categorized options
const SCHEDULE_CATEGORIES: { label: string; options: { value: string; label: string }[] }[] = (() => {
  const groups = new Map<FiringCategory, { value: string; label: string }[]>();
  for (const [key, sched] of Object.entries(FIRING_SCHEDULES)) {
    const cat = sched.category;
    if (!groups.has(cat)) groups.set(cat, []);
    groups.get(cat)!.push({ value: key, label: sched.name });
  }
  const order: FiringCategory[] = ['bisque', 'glaze'];
  return order
    .filter((cat) => groups.has(cat))
    .map((cat) => ({
      label: FIRING_CATEGORY_LABELS[cat],
      options: groups.get(cat)!,
    }));
})();

const FIRST_SCHEDULE_KEY = 'glaze-cone6-standard';

const mono = 'font-[family-name:var(--font-ibm-plex-mono)]';

export function FirePanel({ design, dispatch }: PanelProps) {
  const schedule = design.firingSchedule;
  const enabled = schedule != null;
  const selected = schedule ? FIRING_SCHEDULES[schedule.key] : null;

  return (
    <section className="flex flex-col gap-3">
      <h3 className={`text-[10px] ${mono} uppercase text-[var(--text-secondary)]`}>
        Firing Schedule
      </h3>
      <Checkbox
        label="Specify schedule"
        checked={enabled}
        onChange={(checked) =>
          dispatch({ type: 'SET_FIRING_SCHEDULE', scheduleKey: checked ? FIRST_SCHEDULE_KEY : null })
        }
      />
      {enabled && (
        <>
          <select
            value={schedule.key}
            onChange={(e) => dispatch({ type: 'SET_FIRING_SCHEDULE', scheduleKey: e.target.value })}
            className={`w-full px-2 py-1.5 text-[10px] ${mono} bg-[var(--surface)] border border-[var(--border)] rounded-sm text-[var(--text-primary)] outline-none cursor-pointer`}
          >
            {SCHEDULE_CATEGORIES.map((cat) => (
              <optgroup key={cat.label} label={cat.label}>
                {cat.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          {selected && (
            <>
              {/* Summary stats */}
              <dl className={`grid grid-cols-2 gap-x-4 gap-y-1 text-[10px] ${mono} text-[var(--text-secondary)] mt-1`}>
                <dt>Cone</dt>
                <dd className="text-[var(--text)]">{selected.cone}</dd>
                <dt>Peak temp</dt>
                <dd className="text-[var(--text)]">{selected.peakTempF}&deg;F</dd>
                <dt>Duration</dt>
                <dd className="text-[var(--text)]">~{selected.approxDurationHours}h</dd>
                <dt>Kiln</dt>
                <dd className="text-[var(--text)]">{selected.kilnType} / {selected.atmosphere}</dd>
              </dl>

              {/* Purpose */}
              <p className={`text-[9px] ${mono} text-[var(--text-muted)] leading-relaxed`}>
                {selected.purpose}
              </p>

              {/* Segments table */}
              <div className="flex flex-col gap-1">
                <span className={`text-[9px] ${mono} text-[var(--text-secondary)] uppercase`}>
                  Segments
                </span>
                <div className="border border-[var(--border)] rounded-sm overflow-hidden">
                  <table className={`w-full text-[8px] ${mono}`}>
                    <thead>
                      <tr className="bg-[var(--surface-sunken)] text-[var(--text-secondary)]">
                        <th className="px-1.5 py-1 text-left font-normal">#</th>
                        <th className="px-1.5 py-1 text-right font-normal">&deg;F/hr</th>
                        <th className="px-1.5 py-1 text-right font-normal">Target</th>
                        <th className="px-1.5 py-1 text-right font-normal">Hold</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selected.segments.map((seg) => (
                        <tr
                          key={seg.segment}
                          className="border-t border-[var(--border)]"
                          title={seg.note}
                        >
                          <td className="px-1.5 py-1 text-[var(--text-muted)]">{seg.segment}</td>
                          <td className="px-1.5 py-1 text-right text-[var(--text)]">
                            {typeof seg.rampFPerHr === 'number'
                              ? seg.rampFPerHr > 0
                                ? `+${seg.rampFPerHr}`
                                : seg.rampFPerHr
                              : 'off'}
                          </td>
                          <td className="px-1.5 py-1 text-right text-[var(--text)]">{seg.targetTempF}&deg;F</td>
                          <td className="px-1.5 py-1 text-right text-[var(--text)]">
                            {seg.holdMin > 0 ? `${seg.holdMin}m` : '\u2014'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className={`text-[8px] ${mono} text-[var(--text-muted)] italic`}>
                  Hover rows for segment notes
                </p>
              </div>

              {/* Cooling */}
              <div className="flex flex-col gap-0.5">
                <span className={`text-[9px] ${mono} text-[var(--text-secondary)] uppercase`}>
                  Cooling
                </span>
                <p className={`text-[9px] ${mono} text-[var(--text-muted)] leading-relaxed`}>
                  {selected.cooling}
                </p>
              </div>

              {/* When to use */}
              <div className="flex flex-col gap-0.5">
                <span className={`text-[9px] ${mono} text-[var(--text-secondary)] uppercase`}>
                  When to use
                </span>
                <p className={`text-[9px] ${mono} text-[var(--text-muted)] leading-relaxed`}>
                  {selected.whenToUse}
                </p>
              </div>

              {/* Notes */}
              {selected.notes && (
                <div className="flex flex-col gap-0.5">
                  <span className={`text-[9px] ${mono} text-[var(--text-secondary)] uppercase`}>
                    Notes
                  </span>
                  <p className={`text-[9px] ${mono} text-[var(--text-muted)] leading-relaxed`}>
                    {selected.notes}
                  </p>
                </div>
              )}

              {/* Related glazes */}
              {selected.relatedGlazes.length > 0 && (
                <div className="flex flex-col gap-0.5">
                  <span className={`text-[9px] ${mono} text-[var(--text-secondary)] uppercase`}>
                    Related glazes
                  </span>
                  <ul className={`text-[9px] ${mono} text-[var(--text-muted)] leading-relaxed list-disc pl-3`}>
                    {selected.relatedGlazes.map((g) => (
                      <li key={g}>{g}</li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
