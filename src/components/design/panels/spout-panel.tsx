'use client';

import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { ToggleGroup } from '@/components/ui/toggle-group';
import type {
  PotteryDesign,
  DesignAction,
  SpoutStyle,
  SpoutComponent,
} from '@/lib/geometry/types';

interface PanelProps {
  design: PotteryDesign;
  dispatch: React.Dispatch<DesignAction>;
}

const spoutStyleOptions: { value: SpoutStyle; label: string }[] = [
  { value: 'pulled', label: 'Pulled' },
  { value: 'pinched', label: 'Pinched' },
  { value: 'extruded', label: 'Extruded' },
  { value: 'thrown', label: 'Thrown' },
];

const DEFAULT_SPOUT: SpoutComponent = {
  style: 'pulled',
  attachHeightNorm: 0.8,
  lengthMm: 40,
  baseDiameterMm: 15,
  tipDiameterMm: 8,
  angleDeg: 15,
};

export function SpoutPanel({ design, dispatch }: PanelProps) {
  const spout = design.spout;
  const enabled = spout != null;

  function setSpout(next: SpoutComponent | null) {
    dispatch({ type: 'SET_SPOUT', spout: next });
  }

  function update(field: string, value: number | string) {
    if (!spout) return;
    setSpout({ ...spout, [field]: value });
  }

  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-secondary)]">
        Spout
      </h3>
      <Checkbox
        label="Enable spout"
        checked={enabled}
        onChange={(checked) => setSpout(checked ? DEFAULT_SPOUT : null)}
      />
      {spout && (
        <>
          <ToggleGroup
            options={spoutStyleOptions}
            value={spout.style}
            onChange={(v) => update('style', v)}
          />
          <Slider
            label="Attach height"
            value={spout.attachHeightNorm}
            min={0}
            max={1}
            step={0.05}
            unit=""
            onChange={(v) => update('attachHeightNorm', v)}
          />
          <Slider
            label="Length"
            value={spout.lengthMm}
            min={10}
            max={80}
            onChange={(v) => update('lengthMm', v)}
          />
          <Slider
            label="Base diameter"
            value={spout.baseDiameterMm}
            min={5}
            max={30}
            onChange={(v) => update('baseDiameterMm', v)}
          />
          <Slider
            label="Tip diameter"
            value={spout.tipDiameterMm}
            min={2}
            max={15}
            step={0.5}
            onChange={(v) => update('tipDiameterMm', v)}
          />
          <Slider
            label="Angle"
            value={spout.angleDeg}
            min={-30}
            max={60}
            unit={'\u00B0'}
            onChange={(v) => update('angleDeg', v)}
          />
        </>
      )}
    </section>
  );
}
