'use client';

import { CLAY_BODIES, CLAY_CATEGORY_LABELS, type ClayCategory } from '@/lib/geometry/clay-bodies';
import { ShrinkageCard } from '@/components/design/shrinkage-card';
import type { PotteryDesign, DesignAction } from '@/lib/geometry/types';

interface PanelProps {
  design: PotteryDesign;
  dispatch: React.Dispatch<DesignAction>;
}

// Build categorized options from CLAY_BODIES
const CLAY_CATEGORIES: { label: string; options: { value: string; label: string }[] }[] = (() => {
  const groups = new Map<ClayCategory, { value: string; label: string }[]>();
  for (const [key, body] of Object.entries(CLAY_BODIES)) {
    const cat = body.category ?? 'generic';
    if (!groups.has(cat)) groups.set(cat, []);
    const displayName = body.manufacturer
      ? `${body.name} (${body.manufacturer})`
      : body.name;
    groups.get(cat)!.push({ value: key, label: displayName });
  }
  const order: ClayCategory[] = [
    'generic',
    'white_stoneware',
    'porcelain',
    'speckled_stoneware',
    'grogged_stoneware',
    'buff_stoneware',
    'brown_stoneware',
    'gray_stoneware',
    'red_stoneware',
    'dark_stoneware',
    'textured_stoneware',
    'sculpture_body',
    'low_fire',
    'specialty',
  ];
  return order
    .filter((cat) => groups.has(cat))
    .map((cat) => ({
      label: CLAY_CATEGORY_LABELS[cat],
      options: groups.get(cat)!,
    }));
})();

export function ClayPanel({ design, dispatch }: PanelProps) {
  const { clayBody } = design;
  const selected = CLAY_BODIES[clayBody.key];

  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-secondary)]">
        Clay Body
      </h3>
      <select
        value={clayBody.key}
        onChange={(e) => dispatch({ type: 'SET_CLAY', clayKey: e.target.value })}
        className="w-full px-2 py-1.5 text-[10px] font-[family-name:var(--font-ibm-plex-mono)] bg-[var(--surface)] border border-[var(--border)] rounded-sm text-[var(--text-primary)] outline-none cursor-pointer"
      >
        {CLAY_CATEGORIES.map((cat) => (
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
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] mt-1">
            <dt>Shrinkage</dt>
            <dd className="text-[var(--text)]">{selected.shrinkage}%</dd>
            <dt>Density</dt>
            <dd className="text-[var(--text)]">{selected.density} g/cm&sup3;</dd>
            <dt>Cone</dt>
            <dd className="text-[var(--text)]">{selected.cone}</dd>
            {selected.absorptionPct != null && (
              <>
                <dt>Absorption</dt>
                <dd className="text-[var(--text)]">{selected.absorptionPct}%</dd>
              </>
            )}
            {selected.firedColor && (
              <>
                <dt>Fired color</dt>
                <dd className="text-[var(--text)]">{selected.firedColor}</dd>
              </>
            )}
            {selected.texture && (
              <>
                <dt>Texture</dt>
                <dd className="text-[var(--text)]">{selected.texture}</dd>
              </>
            )}
            {selected.manufacturer && (
              <>
                <dt>Manufacturer</dt>
                <dd className="text-[var(--text)]">{selected.manufacturer}</dd>
              </>
            )}
            <dt>Type</dt>
            <dd className="text-[var(--text)]">{selected.desc}</dd>
          </dl>
          {selected.studioNotes && (
            <p className="text-[9px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)] leading-relaxed">
              {selected.studioNotes}
            </p>
          )}
          <ShrinkageCard
            clayBody={design.clayBody}
            wetDiameterMm={design.vessel.rimDiameterMm}
          />
        </>
      )}
    </section>
  );
}
