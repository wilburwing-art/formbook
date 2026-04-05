'use client';

import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { ToggleGroup } from '@/components/ui/toggle-group';
import { CurveEditor } from '@/components/design/curve-editor';
import type { PotteryDesign, DesignAction, LidStyle, LidSeatType, LidComponent, Point } from '@/lib/geometry/types';

interface PanelProps {
  design: PotteryDesign;
  dispatch: React.Dispatch<DesignAction>;
}

const lidStyleOptions: { value: LidStyle; label: string }[] = [
  { value: 'flat', label: 'Flat' },
  { value: 'domed', label: 'Domed' },
];

const seatTypeOptions: { value: LidSeatType; label: string }[] = [
  { value: 'cap', label: 'Cap' },
  { value: 'gallery', label: 'Gallery' },
  { value: 'flange', label: 'Flange' },
  { value: 'inset', label: 'Drop-in' },
  { value: 'plug', label: 'Plug' },
];

const DEFAULT_LID: LidComponent = {
  style: 'flat',
  params: {
    heightMm: 15,
    overlapMm: 5,
    knobHeightMm: 15,
    knobDiameterMm: 20,
    seatType: 'cap',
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

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function patchParams(field: string, value: any) {
    if (!lid) return;
    setLid({
      ...lid,
      params: { ...lid.params, [field]: value },
    });
  }

  const hasVent = lid?.params.ventHole != null;

  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-secondary)]">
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
          <div className="flex flex-col gap-1 mt-1">
            <label className="text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]">
              Seat type
            </label>
            <ToggleGroup
              options={seatTypeOptions}
              value={lid.params.seatType ?? 'cap'}
              onChange={(v) => patchParams('seatType', v)}
            />
          </div>
          <Slider
            label="Height"
            value={lid.params.heightMm}
            min={5}
            max={50}
            onChange={(v) => patchParams('heightMm', v)}
          />
          {lid.style === 'domed' && (
            <Slider
              label="Dome curvature"
              value={lid.params.domeCurvature ?? 0.5}
              min={0}
              max={1}
              step={0.05}
              onChange={(v) => patchParams('domeCurvature', v)}
            />
          )}
          <Slider
            label="Lid thickness"
            value={lid.params.lidWallThicknessMm ?? (design.vessel.wallThicknessMm * 0.7)}
            min={2}
            max={12}
            step={0.5}
            onChange={(v) => patchParams('lidWallThicknessMm', v)}
          />
          <Slider
            label="Overlap"
            value={lid.params.overlapMm}
            min={2}
            max={20}
            step={0.5}
            onChange={(v) => patchParams('overlapMm', v)}
          />
          {lid.params.seatType === 'inset' && (
            <Slider
              label="Inset depth"
              value={lid.params.insetDepthMm ?? 5}
              min={2}
              max={12}
              step={0.5}
              onChange={(v) => patchParams('insetDepthMm', v)}
            />
          )}
          {lid.params.seatType === 'gallery' && (
            <Slider
              label="Gallery depth"
              value={lid.params.galleryDepthMm ?? 5}
              min={3}
              max={15}
              step={0.5}
              onChange={(v) => patchParams('galleryDepthMm', v)}
            />
          )}
          {(lid.params.seatType === 'flange' || lid.params.seatType === 'plug') && (
            <Slider
              label={lid.params.seatType === 'plug' ? 'Plug depth' : 'Flange depth'}
              value={lid.params.flangeDepthMm ?? 8}
              min={3}
              max={20}
              onChange={(v) => patchParams('flangeDepthMm', v)}
            />
          )}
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
            <label className="text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]">
              Knob style
            </label>
            <select
              value={lid.params.knobStyle ?? 'button'}
              onChange={(e) => patchParams('knobStyle', e.target.value as 'button' | 'mushroom' | 'loop' | 'sculptural' | 'recessed')}
              className="w-full px-2 py-1.5 text-[13px] font-[family-name:var(--font-ibm-plex-mono)] bg-[var(--surface)] border border-[var(--border)] rounded-sm text-[var(--text-primary)] outline-none cursor-pointer"
            >
              <option value="button">Button</option>
              <option value="mushroom">Mushroom</option>
              <option value="loop">Loop</option>
              <option value="sculptural">Sculptural</option>
              <option value="recessed">Recessed</option>
            </select>
          </div>
          <Checkbox
            label="Vent holes"
            checked={hasVent}
            onChange={(checked) =>
              patchParams('ventHole', checked ? { diameterMm: 5, positionNorm: 0.5, count: 1 } : undefined)
            }
          />
          {hasVent && (
            <>
              <Slider
                label="Vent diameter"
                value={lid.params.ventHole!.diameterMm}
                min={2}
                max={15}
                step={0.5}
                onChange={(v) => patchParams('ventHole', { ...lid.params.ventHole!, diameterMm: v })}
              />
              <Slider
                label="Position"
                value={lid.params.ventHole!.positionNorm ?? 1}
                min={0}
                max={1}
                step={0.05}
                onChange={(v) => patchParams('ventHole', { ...lid.params.ventHole!, positionNorm: v })}
              />
              <Slider
                label="Count"
                value={lid.params.ventHole!.count ?? 1}
                min={1}
                max={12}
                step={1}
                onChange={(v) => patchParams('ventHole', { ...lid.params.ventHole!, count: v })}
              />
            </>
          )}
          <Checkbox
            label="Customize lid profile"
            checked={lid.params.customOuterPath != null}
            onChange={(checked) => {
              if (checked) {
                const rimR = design.vessel.rimDiameterMm / 2;
                const h = lid.params.heightMm;
                const seedPoints: Point[] = lid.style === 'domed'
                  ? [
                      { x: rimR, y: 0 },
                      { x: rimR * 0.8, y: h * 0.5 },
                      { x: rimR * 0.4, y: h * 0.85 },
                      { x: 0, y: h },
                    ]
                  : [
                      { x: rimR, y: 0 },
                      { x: rimR, y: h * 0.3 },
                      { x: 0, y: h * 0.3 },
                    ];
                patchParams('customOuterPath', seedPoints);
              } else {
                patchParams('customOuterPath', undefined);
              }
            }}
          />
          {lid.params.customOuterPath && (
            <CurveEditor
              points={lid.params.customOuterPath}
              onChange={(pts) => patchParams('customOuterPath', pts)}
              width={260}
              height={140}
              xLabel="radius (mm)"
              yLabel="height (mm)"
              minPoints={3}
              includeCenterline
            />
          )}
        </>
      )}
    </section>
  );
}
