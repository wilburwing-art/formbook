'use client';

import { Slider } from '@/components/ui/slider';
import { ToggleGroup } from '@/components/ui/toggle-group';
import { RIM_TYPES, type RimTypeKey } from '@/lib/geometry/rim-types';
import type { PotteryDesign, DesignAction } from '@/lib/geometry/types';

interface PanelProps {
  design: PotteryDesign;
  dispatch: React.Dispatch<DesignAction>;
}

const rimOptions = (Object.keys(RIM_TYPES) as RimTypeKey[]).map((key) => ({
  value: key,
  label: RIM_TYPES[key].name,
}));

export function RimPanel({ design, dispatch }: PanelProps) {
  const { rim } = design;

  function patch(field: string, value: number | string) {
    dispatch({ type: 'SET_RIM', patch: { [field]: value } });
  }

  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-secondary)]">
        Rim
      </h3>
      <ToggleGroup
        options={rimOptions}
        value={rim.typeKey as RimTypeKey}
        onChange={(v) => patch('typeKey', v)}
        className="flex-wrap"
      />
      <Slider
        label="Flare"
        value={rim.flareMm}
        min={0}
        max={20}
        step={0.5}
        onChange={(v) => patch('flareMm', v)}
      />
      <Slider
        label="Lip height"
        value={rim.lipHeightMm}
        min={1}
        max={10}
        step={0.5}
        onChange={(v) => patch('lipHeightMm', v)}
      />
      <Slider
        label="Overhang"
        value={rim.overHangMm}
        min={0}
        max={10}
        step={0.5}
        onChange={(v) => patch('overHangMm', v)}
      />
    </section>
  );
}
