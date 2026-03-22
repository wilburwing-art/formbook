'use client';

import { Slider } from '@/components/ui/slider';
import { CustomProfileEditor } from '@/components/design/custom-profile-editor';
import type { PotteryDesign, DesignAction } from '@/lib/geometry/types';

interface PanelProps {
  design: PotteryDesign;
  dispatch: React.Dispatch<DesignAction>;
}

export function BodyPanel({ design, dispatch }: PanelProps) {
  const { vessel } = design;

  function patch(field: string, value: number) {
    dispatch({ type: 'SET_BODY', patch: { [field]: value } });
  }

  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-secondary)]">
        Body
      </h3>
      <Slider
        label="Height"
        value={vessel.heightMm}
        min={20}
        max={200}
        onChange={(v) => patch('heightMm', v)}
      />
      <Slider
        label="Rim diameter"
        value={vessel.rimDiameterMm}
        min={40}
        max={300}
        onChange={(v) => patch('rimDiameterMm', v)}
      />
      <Slider
        label="Base diameter"
        value={vessel.baseDiameterMm}
        min={20}
        max={200}
        onChange={(v) => patch('baseDiameterMm', v)}
      />
      <Slider
        label="Wall thickness"
        value={vessel.wallThicknessMm}
        min={2}
        max={15}
        step={0.5}
        onChange={(v) => patch('wallThicknessMm', v)}
      />
      <Slider
        label="Floor thickness"
        value={vessel.floorThicknessMm}
        min={3}
        max={20}
        onChange={(v) => patch('floorThicknessMm', v)}
      />
      {vessel.profileKey === 'custom' && (
        <CustomProfileEditor design={design} dispatch={dispatch} />
      )}
    </section>
  );
}
