'use client';

import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { ToggleGroup } from '@/components/ui/toggle-group';
import { CurveEditor } from '@/components/design/curve-editor';
import { RIM_TYPES, type RimTypeKey } from '@/lib/geometry/rim-types';
import type { PotteryDesign, DesignAction, Point } from '@/lib/geometry/types';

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
      <h3 className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-secondary)]">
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
      <Checkbox
        label="Customize profile"
        checked={rim.customPath != null}
        onChange={(checked) => {
          if (checked) {
            const rimR = design.vessel.rimDiameterMm / 2;
            const wt = design.vessel.wallThicknessMm;
            const iR = rimR - wt;
            const h = rim.lipHeightMm;
            const seedPoints: Point[] = [
              { x: iR, y: 0 },
              { x: iR - rim.flareMm * 0.5, y: h * 0.5 },
              { x: iR, y: h },
              { x: rimR, y: h },
              { x: rimR + rim.overHangMm, y: h * 0.5 },
              { x: rimR, y: 0 },
            ];
            dispatch({ type: 'SET_RIM', patch: { customPath: seedPoints } });
          } else {
            dispatch({ type: 'SET_RIM', patch: { customPath: undefined } });
          }
        }}
      />
      {rim.customPath && (
        <CurveEditor
          points={rim.customPath}
          onChange={(pts) => dispatch({ type: 'SET_RIM', patch: { customPath: pts } })}
          width={260}
          height={140}
          xLabel="radius (mm)"
          yLabel="height (mm)"
          minPoints={3}
          includeCenterline={false}
        />
      )}
    </section>
  );
}
