'use client';

import { useState } from 'react';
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
      <VariableWallThickness vessel={vessel} dispatch={dispatch} />
      <Slider
        label="Floor thickness"
        value={vessel.floorThicknessMm}
        min={3}
        max={20}
        onChange={(v) => patch('floorThicknessMm', v)}
      />

      <CustomProfileEditor design={design} dispatch={dispatch} />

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

// ---------------------------------------------------------------------------
// Variable wall thickness sub-component
// ---------------------------------------------------------------------------

function VariableWallThickness({
  vessel,
  dispatch,
}: {
  vessel: PotteryDesign['vessel'];
  dispatch: React.Dispatch<DesignAction>;
}) {
  const profile = vessel.wallThicknessProfile;
  const isVariable = !!profile?.length;

  function toggle(checked: boolean) {
    if (checked) {
      // Default: thicker at base (1.3x), thinner at rim (0.85x)
      const base = vessel.wallThicknessMm * 1.3;
      const rim = vessel.wallThicknessMm * 0.85;
      dispatch({
        type: 'SET_BODY',
        patch: { wallThicknessProfile: [[0, base], [1, rim]] },
      });
    } else {
      dispatch({
        type: 'SET_BODY',
        patch: { wallThicknessProfile: undefined },
      });
    }
  }

  function updatePoint(idx: number, field: 'height' | 'thickness', value: number) {
    if (!profile) return;
    const next = profile.map((p, i): [number, number] =>
      i === idx
        ? field === 'height' ? [value, p[1]] : [p[0], value]
        : [p[0], p[1]],
    );
    dispatch({ type: 'SET_BODY', patch: { wallThicknessProfile: next } });
  }

  function addMidpoint() {
    if (!profile || profile.length < 2) return;
    const sorted = [...profile].sort((a, b) => a[0] - b[0]);
    // Find the largest gap and add a midpoint
    let maxGap = 0;
    let gapIdx = 0;
    for (let i = 1; i < sorted.length; i++) {
      const gap = sorted[i][0] - sorted[i - 1][0];
      if (gap > maxGap) { maxGap = gap; gapIdx = i; }
    }
    const midH = (sorted[gapIdx - 1][0] + sorted[gapIdx][0]) / 2;
    const midT = (sorted[gapIdx - 1][1] + sorted[gapIdx][1]) / 2;
    const next: [number, number][] = [...sorted.slice(0, gapIdx), [midH, midT], ...sorted.slice(gapIdx)];
    dispatch({ type: 'SET_BODY', patch: { wallThicknessProfile: next } });
  }

  function removePoint(idx: number) {
    if (!profile || profile.length <= 2) return;
    const next = profile.filter((_, i) => i !== idx);
    dispatch({ type: 'SET_BODY', patch: { wallThicknessProfile: next } });
  }

  return (
    <>
      <Checkbox
        label="Variable wall"
        checked={isVariable}
        onChange={toggle}
      />
      {isVariable && profile && (
        <div className="flex flex-col gap-2 pl-2 border-l-2 border-[var(--border)]">
          {profile.map((pt, i) => {
            const isEndpoint = pt[0] === 0 || pt[0] === 1;
            return (
              <div key={i} className="flex flex-col gap-1">
                <div className="flex items-center gap-1">
                  <span className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] w-12">
                    {pt[0] === 0 ? 'Base' : pt[0] === 1 ? 'Rim' : `${(pt[0] * 100).toFixed(0)}%`}
                  </span>
                  {!isEndpoint && (
                    <button
                      onClick={() => removePoint(i)}
                      className="text-[10px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      x
                    </button>
                  )}
                </div>
                {!isEndpoint && (
                  <Slider
                    label="Height"
                    value={pt[0]}
                    min={0.05}
                    max={0.95}
                    step={0.05}
                    onChange={(v) => updatePoint(i, 'height', v)}
                  />
                )}
                <Slider
                  label="Thickness"
                  value={pt[1]}
                  min={2}
                  max={15}
                  step={0.5}
                  onChange={(v) => updatePoint(i, 'thickness', v)}
                />
              </div>
            );
          })}
          <button
            onClick={addMidpoint}
            className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer text-left"
          >
            + Add control point
          </button>
        </div>
      )}
    </>
  );
}
