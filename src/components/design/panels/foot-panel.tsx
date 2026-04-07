'use client';

import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { ToggleGroup } from '@/components/ui/toggle-group';
import { CurveEditor } from '@/components/design/curve-editor';
import type { PotteryDesign, DesignAction, FootStyle, Point } from '@/lib/geometry/types';

interface PanelProps {
  design: PotteryDesign;
  dispatch: React.Dispatch<DesignAction>;
}

const footStyleOptions: { value: FootStyle; label: string }[] = [
  { value: 'trimmed', label: 'Trimmed' },
  { value: 'flat', label: 'Flat' },
  { value: 'recessed', label: 'Recessed' },
  { value: 'chamfered', label: 'Chamfered' },
  { value: 'rounded', label: 'Rounded' },
  { value: 'undercut', label: 'Undercut' },
  { value: 'angled', label: 'Angled' },
  { value: 'pedestal', label: 'Pedestal' },
];

export function FootPanel({ design, dispatch }: PanelProps) {
  const { foot } = design;

  function patch(field: string, value: number | string) {
    dispatch({ type: 'SET_FOOT', patch: { [field]: value } });
  }

  function patchPedestal(field: string, value: number) {
    dispatch({
      type: 'SET_FOOT',
      patch: {
        pedestalParams: {
          stemHeightMm: foot.pedestalParams?.stemHeightMm ?? 30,
          stemDiameterMidMm: foot.pedestalParams?.stemDiameterMidMm ?? 20,
          baseDiameterMm: foot.pedestalParams?.baseDiameterMm ?? 80,
          [field]: value,
        },
      },
    });
  }

  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-secondary)]">
        Foot
      </h3>
      <ToggleGroup
        options={footStyleOptions}
        value={foot.style}
        onChange={(v) => patch('style', v)}
      />
      {foot.style !== 'flat' && (
        <>
          <Slider
            label="Height"
            value={foot.heightMm}
            min={1}
            max={15}
            step={0.5}
            onChange={(v) => patch('heightMm', v)}
          />
          <Slider
            label="Diameter"
            value={foot.diameterMm}
            min={20}
            max={200}
            onChange={(v) => patch('diameterMm', v)}
          />
          <Slider
            label="Inner diameter"
            value={foot.innerDiameterMm}
            min={10}
            max={180}
            onChange={(v) => patch('innerDiameterMm', v)}
          />
        </>
      )}
      {foot.style === 'pedestal' && (
        <>
          <div className="border-t border-[var(--border)] pt-2 mt-1">
            <span className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]">
              Pedestal
            </span>
          </div>
          <Slider
            label="Stem height"
            value={foot.pedestalParams?.stemHeightMm ?? 30}
            min={10}
            max={100}
            onChange={(v) => patchPedestal('stemHeightMm', v)}
          />
          <Slider
            label="Stem mid diameter"
            value={foot.pedestalParams?.stemDiameterMidMm ?? 20}
            min={10}
            max={80}
            onChange={(v) => patchPedestal('stemDiameterMidMm', v)}
          />
          <Slider
            label="Base diameter"
            value={foot.pedestalParams?.baseDiameterMm ?? 80}
            min={20}
            max={200}
            onChange={(v) => patchPedestal('baseDiameterMm', v)}
          />
        </>
      )}
      <Checkbox
        label="Customize profile"
        checked={foot.customPath != null}
        onChange={(checked) => {
          if (checked) {
            const r = foot.diameterMm / 2;
            const ir = foot.innerDiameterMm / 2;
            const h = foot.heightMm;
            const seedPoints: Point[] = [
              { x: ir, y: 0 },
              { x: r, y: 0 },
              { x: r, y: -h },
              { x: ir, y: -h },
            ];
            dispatch({ type: 'SET_FOOT', patch: { customPath: seedPoints } });
          } else {
            dispatch({ type: 'SET_FOOT', patch: { customPath: undefined } });
          }
        }}
      />
      {foot.customPath && (
        <CurveEditor
          points={foot.customPath}
          onChange={(pts) => dispatch({ type: 'SET_FOOT', patch: { customPath: pts } })}
          width={260}
          height={140}
          xLabel="radius (mm)"
          yLabel="height (mm)"
          minPoints={3}
          includeCenterline={false}
          smooth={false}
        />
      )}
    </section>
  );
}
