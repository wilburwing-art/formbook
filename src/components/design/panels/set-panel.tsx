'use client';

import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { ToggleGroup } from '@/components/ui/toggle-group';
import type { PotteryDesign, DesignAction, SetMode } from '@/lib/geometry/types';

interface PanelProps {
  design: PotteryDesign;
  dispatch: React.Dispatch<DesignAction>;
}

const setModeOptions: { value: SetMode; label: string }[] = [
  { value: 'nesting', label: 'Nesting' },
  { value: 'stacking', label: 'Stacking' },
];

export function SetPanel({ design, dispatch }: PanelProps) {
  const config = design.setConfig;
  const enabled = config != null;

  function patch(field: string, value: number | string) {
    dispatch({ type: 'SET_CONFIG', patch: { [field]: value } });
  }

  function toggle(checked: boolean) {
    // SET_CONFIG always patches into setConfig (no null variant).
    // count=1 serves as the disabled state; renderers treat count<=1 as single vessel.
    dispatch({
      type: 'SET_CONFIG',
      patch: checked
        ? { mode: 'nesting', count: 3, nestingGapMm: 5, stackingLedgeMm: 3 }
        : { count: 1 },
    });
  }

  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-secondary)]">
        Set
      </h3>
      <Checkbox
        label="Enable set"
        checked={enabled && (config?.count ?? 1) > 1}
        onChange={toggle}
      />
      {enabled && (config?.count ?? 1) > 1 && (
        <>
          <ToggleGroup
            options={setModeOptions}
            value={config.mode}
            onChange={(v) => patch('mode', v)}
          />
          <Slider
            label="Count"
            value={config.count}
            min={1}
            max={8}
            unit=""
            onChange={(v) => patch('count', v)}
          />
          <Slider
            label="Nesting gap"
            value={config.nestingGapMm}
            min={1}
            max={15}
            step={0.5}
            onChange={(v) => patch('nestingGapMm', v)}
          />
          <Slider
            label="Stacking ledge"
            value={config.stackingLedgeMm}
            min={1}
            max={10}
            step={0.5}
            onChange={(v) => patch('stackingLedgeMm', v)}
          />
        </>
      )}
    </section>
  );
}
