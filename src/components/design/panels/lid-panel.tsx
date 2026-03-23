'use client';

import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { ToggleGroup } from '@/components/ui/toggle-group';
import type { PotteryDesign, DesignAction, LidStyle, LidComponent } from '@/lib/geometry/types';

interface PanelProps {
  design: PotteryDesign;
  dispatch: React.Dispatch<DesignAction>;
}

const lidStyleOptions: { value: LidStyle; label: string }[] = [
  { value: 'flat', label: 'Flat' },
  { value: 'domed', label: 'Domed' },
  { value: 'inset', label: 'Inset' },
  { value: 'flange', label: 'Flange' },
];

const DEFAULT_LID: LidComponent = {
  style: 'flat',
  params: {
    heightMm: 15,
    overlapMm: 5,
    knobHeightMm: 15,
    knobDiameterMm: 20,
  },
};

export function LidPanel({ design, dispatch }: PanelProps) {
  const lid = design.lid;
  const enabled = lid != null;

  function setLid(next: LidComponent | null) {
    dispatch({ type: 'SET_LID', lid: next });
  }

  function patchLid(updates: Partial<LidComponent>) {
    if (!lid) return;
    setLid({ ...lid, ...updates });
  }

  function patchParams(field: string, value: number | string | { diameterMm: number } | undefined) {
    if (!lid) return;
    setLid({
      ...lid,
      params: { ...lid.params, [field]: value },
    });
  }

  const hasVent = lid?.params.ventHole != null;

  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-secondary)]">
        Lid
      </h3>
      <Checkbox
        label="Enable lid"
        checked={enabled}
        onChange={(checked) => setLid(checked ? DEFAULT_LID : null)}
      />
      {lid && (
        <>
          <ToggleGroup
            options={lidStyleOptions}
            value={lid.style}
            onChange={(v) => patchLid({ style: v })}
          />
          <Slider
            label="Height"
            value={lid.params.heightMm}
            min={5}
            max={50}
            onChange={(v) => patchParams('heightMm', v)}
          />
          <Slider
            label="Overlap"
            value={lid.params.overlapMm}
            min={2}
            max={20}
            step={0.5}
            onChange={(v) => patchParams('overlapMm', v)}
          />
          <Slider
            label="Knob height"
            value={lid.params.knobHeightMm}
            min={5}
            max={30}
            onChange={(v) => patchParams('knobHeightMm', v)}
          />
          <Slider
            label="Knob diameter"
            value={lid.params.knobDiameterMm}
            min={10}
            max={40}
            onChange={(v) => patchParams('knobDiameterMm', v)}
          />
          <div className="flex flex-col gap-1">
            <label className="text-[9px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]">
              Knob style
            </label>
            <select
              value={lid.params.knobStyle ?? 'button'}
              onChange={(e) => patchParams('knobStyle', e.target.value as 'button' | 'mushroom' | 'loop' | 'sculptural' | 'recessed')}
              className="w-full px-2 py-1.5 text-[10px] font-[family-name:var(--font-ibm-plex-mono)] bg-[var(--surface)] border border-[var(--border)] rounded-sm text-[var(--text-primary)] outline-none cursor-pointer"
            >
              <option value="button">Button</option>
              <option value="mushroom">Mushroom</option>
              <option value="loop">Loop</option>
              <option value="sculptural">Sculptural</option>
              <option value="recessed">Recessed</option>
            </select>
          </div>
          <Checkbox
            label="Vent hole"
            checked={hasVent}
            onChange={(checked) =>
              patchParams('ventHole', checked ? { diameterMm: 5 } : undefined)
            }
          />
          {hasVent && (
            <Slider
              label="Vent diameter"
              value={lid.params.ventHole!.diameterMm}
              min={2}
              max={15}
              step={0.5}
              onChange={(v) => patchParams('ventHole', { diameterMm: v })}
            />
          )}
        </>
      )}
    </section>
  );
}
