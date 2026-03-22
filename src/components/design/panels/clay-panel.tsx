'use client';

import { ToggleGroup } from '@/components/ui/toggle-group';
import { CLAY_BODIES } from '@/lib/geometry/clay-bodies';
import { ShrinkageCard } from '@/components/design/shrinkage-card';
import type { PotteryDesign, DesignAction } from '@/lib/geometry/types';

interface PanelProps {
  design: PotteryDesign;
  dispatch: React.Dispatch<DesignAction>;
}

const clayOptions = Object.entries(CLAY_BODIES).map(([key, body]) => ({
  value: key,
  label: body.name,
}));

export function ClayPanel({ design, dispatch }: PanelProps) {
  const { clayBody } = design;
  const selected = CLAY_BODIES[clayBody.key];

  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-secondary)]">
        Clay Body
      </h3>
      <ToggleGroup
        options={clayOptions}
        value={clayBody.key}
        onChange={(v) => dispatch({ type: 'SET_CLAY', clayKey: v })}
        className="flex-wrap"
      />
      {selected && (
        <>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] mt-1">
            <dt>Shrinkage</dt>
            <dd className="text-[var(--text)]">{selected.shrinkage}%</dd>
            <dt>Density</dt>
            <dd className="text-[var(--text)]">{selected.density} g/cm&sup3;</dd>
            <dt>Cone</dt>
            <dd className="text-[var(--text)]">{selected.cone}</dd>
            <dt>Type</dt>
            <dd className="text-[var(--text)]">{selected.desc}</dd>
          </dl>
          <ShrinkageCard
            clayBody={design.clayBody}
            wetDiameterMm={design.vessel.rimDiameterMm}
          />
        </>
      )}
    </section>
  );
}
