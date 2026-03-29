'use client';

import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { CustomProfileEditor } from '@/components/design/custom-profile-editor';
import type { PotteryDesign, DesignAction, PerforationPattern } from '@/lib/geometry/types';

interface PanelProps {
  design: PotteryDesign;
  dispatch: React.Dispatch<DesignAction>;
}

const PERF_PATTERNS: { value: PerforationPattern; label: string }[] = [
  { value: 'grid', label: 'Grid' },
  { value: 'radial', label: 'Radial' },
  { value: 'random', label: 'Random' },
];

export function BodyPanel({ design, dispatch }: PanelProps) {
  const { vessel } = design;
  const hasPerforations = !!vessel.perforations;

  function patch(field: string, value: number) {
    dispatch({ type: 'SET_BODY', patch: { [field]: value } });
  }

  function togglePerforations(checked: boolean) {
    if (checked) {
      dispatch({
        type: 'SET_PERFORATIONS',
        perforations: {
          pattern: 'grid',
          holeDiameterMm: 5,
          spacingMm: 8,
          startHeightNorm: 0.2,
          endHeightNorm: 0.8,
        },
      });
    } else {
      dispatch({ type: 'SET_PERFORATIONS', perforations: null });
    }
  }

  function patchPerf(field: string, value: number | string) {
    if (!vessel.perforations) return;
    dispatch({
      type: 'SET_PERFORATIONS',
      perforations: { ...vessel.perforations, [field]: value },
    });
  }

  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-secondary)]">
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

      {/* On desktop the curve editor lives in the main viewport; show here only on mobile */}
      <div className="md:hidden">
        <CustomProfileEditor design={design} dispatch={dispatch} />
      </div>

      <Checkbox
        label="Perforated"
        checked={hasPerforations}
        onChange={togglePerforations}
      />

      {hasPerforations && vessel.perforations && (
        <div className="flex flex-col gap-2 pl-2 border-l-2 border-[var(--border)]">
          <div className="flex gap-1">
            {PERF_PATTERNS.map((pp) => (
              <button
                key={pp.value}
                onClick={() => patchPerf('pattern', pp.value)}
                className={`text-xs px-1.5 py-0.5 rounded-sm font-[family-name:var(--font-ibm-plex-mono)] cursor-pointer transition-colors ${
                  vessel.perforations!.pattern === pp.value
                    ? 'bg-[var(--ink)] text-[var(--paper)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                }`}
              >
                {pp.label}
              </button>
            ))}
          </div>
          <Slider
            label="Hole diameter"
            value={vessel.perforations.holeDiameterMm}
            min={2}
            max={20}
            step={0.5}
            onChange={(v) => patchPerf('holeDiameterMm', v)}
          />
          <Slider
            label="Spacing"
            value={vessel.perforations.spacingMm}
            min={2}
            max={30}
            onChange={(v) => patchPerf('spacingMm', v)}
          />
          <Slider
            label="Start height"
            value={vessel.perforations.startHeightNorm}
            min={0}
            max={0.9}
            step={0.05}
            onChange={(v) => patchPerf('startHeightNorm', v)}
          />
          <Slider
            label="End height"
            value={vessel.perforations.endHeightNorm}
            min={0.1}
            max={1}
            step={0.05}
            onChange={(v) => patchPerf('endHeightNorm', v)}
          />
        </div>
      )}
    </section>
  );
}
