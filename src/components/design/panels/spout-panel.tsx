'use client';

import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { InfoDisclosure } from '@/components/ui/info-disclosure';
import { CurveEditor } from '@/components/design/curve-editor';
import { resolveOuterWall } from '@/lib/geometry/assembly';
import { computeBalance, applySuggestedSpout } from '@/lib/geometry/balance';
import { useInsights } from '@/lib/insights/insights-context';
import type {
  PotteryDesign,
  DesignAction,
  SpoutStyle,
  SpoutComponent,
  Point,
  ProfilePoint,
} from '@/lib/geometry/types';

interface PanelProps {
  design: PotteryDesign;
  dispatch: React.Dispatch<DesignAction>;
}

const SPOUT_CATEGORIES: { label: string; options: { value: SpoutStyle; label: string }[] }[] = [
  {
    label: 'Lip / Pinch',
    options: [
      { value: 'pulled', label: 'Pulled Lip' },
      { value: 'pinched', label: 'Pinched' },
      { value: 'deep-v', label: 'Deep V' },
      { value: 'folded-lip', label: 'Folded Lip' },
    ],
  },
  {
    label: 'Tubular',
    options: [
      { value: 'thrown', label: 'Thrown' },
      { value: 'extruded', label: 'Extruded' },
      { value: 'tapered-tubular', label: 'Tapered' },
      { value: 's-curve-spout', label: 'S-Curve' },
      { value: 'gooseneck', label: 'Gooseneck' },
    ],
  },
  {
    label: 'Formed',
    options: [
      { value: 'angular-cut', label: 'Angular Cut' },
      { value: 'open-trough', label: 'Open Trough' },
      { value: 'double-lip', label: 'Double Lip' },
    ],
  },
  {
    label: 'Beak',
    options: [
      { value: 'beak-short', label: 'Short Beak' },
      { value: 'beak-long', label: 'Long Beak' },
      { value: 'duck-bill', label: 'Duck Bill' },
    ],
  },
  {
    label: 'Specialty',
    options: [
      { value: 'strainer', label: 'Strainer' },
      { value: 'cruet', label: 'Cruet' },
    ],
  },
];

const STYLE_DEFAULTS: Record<string, Partial<SpoutComponent>> = {
  pulled: { lengthMm: 40, baseDiameterMm: 15, tipDiameterMm: 8, angleDeg: 15, attachHeightNorm: 0.9 },
  pinched: { lengthMm: 20, baseDiameterMm: 20, tipDiameterMm: 12, angleDeg: 10, attachHeightNorm: 0.95 },
  'deep-v': { lengthMm: 15, baseDiameterMm: 15, tipDiameterMm: 6, angleDeg: 0, attachHeightNorm: 0.95 },
  'folded-lip': { lengthMm: 20, baseDiameterMm: 15, tipDiameterMm: 8, angleDeg: 5, attachHeightNorm: 0.95 },
  thrown: { lengthMm: 50, baseDiameterMm: 15, tipDiameterMm: 8, angleDeg: 20, attachHeightNorm: 0.7 },
  extruded: { lengthMm: 45, baseDiameterMm: 12, tipDiameterMm: 8, angleDeg: 15, attachHeightNorm: 0.7 },
  'tapered-tubular': { lengthMm: 55, baseDiameterMm: 18, tipDiameterMm: 6, angleDeg: 20, attachHeightNorm: 0.7 },
  's-curve-spout': { lengthMm: 60, baseDiameterMm: 15, tipDiameterMm: 8, angleDeg: 15, attachHeightNorm: 0.65 },
  gooseneck: { lengthMm: 70, baseDiameterMm: 15, tipDiameterMm: 5, angleDeg: 30, attachHeightNorm: 0.5 },
  'angular-cut': { lengthMm: 35, baseDiameterMm: 15, tipDiameterMm: 8, angleDeg: 15, attachHeightNorm: 0.7 },
  'open-trough': { lengthMm: 30, baseDiameterMm: 20, tipDiameterMm: 15, angleDeg: 10, attachHeightNorm: 0.85 },
  'double-lip': { lengthMm: 20, baseDiameterMm: 20, tipDiameterMm: 12, angleDeg: 0, attachHeightNorm: 0.95 },
  'beak-short': { lengthMm: 25, baseDiameterMm: 12, tipDiameterMm: 5, angleDeg: 15, attachHeightNorm: 0.7 },
  'beak-long': { lengthMm: 65, baseDiameterMm: 15, tipDiameterMm: 6, angleDeg: 20, attachHeightNorm: 0.6 },
  'duck-bill': { lengthMm: 35, baseDiameterMm: 15, tipDiameterMm: 12, angleDeg: 10, attachHeightNorm: 0.7 },
  strainer: { lengthMm: 50, baseDiameterMm: 15, tipDiameterMm: 8, angleDeg: 20, attachHeightNorm: 0.7 },
  cruet: { lengthMm: 30, baseDiameterMm: 6, tipDiameterMm: 3, angleDeg: 25, attachHeightNorm: 0.7 },
};

const DEFAULT_SPOUT: SpoutComponent = {
  style: 'pulled',
  attachHeightNorm: 0.8,
  lengthMm: 40,
  baseDiameterMm: 15,
  tipDiameterMm: 8,
  angleDeg: 15,
};

function scaleSpoutToVessel(spout: SpoutComponent, vesselHeightMm: number): SpoutComponent {
  // Clamp spout length to vessel height to avoid disproportionate spouts on small forms
  const maxLength = Math.max(vesselHeightMm * 0.8, 10);
  return {
    ...spout,
    lengthMm: Math.min(spout.lengthMm, Math.round(maxLength)),
  };
}

export function SpoutPanel({ design, dispatch }: PanelProps) {
  const { fillLevel, setFillLevel } = useInsights();
  const spout = design.spout;
  const enabled = spout != null;
  const vesselHeight = design.vessel.heightMm;

  function setSpout(next: SpoutComponent | null) {
    dispatch({ type: 'SET_SPOUT', spout: next });
  }

  function update(field: string, value: number | string) {
    if (!spout) return;
    setSpout({ ...spout, [field]: value });
  }

  function suggestPlacement() {
    if (!spout) return;
    const cgEstimate = vesselHeight * 0.45;
    const suggestion = computeBalance(design, cgEstimate);
    if (!suggestion?.spout) return;
    setSpout(applySuggestedSpout(spout, suggestion.spout));
  }

  function onStyleChange(style: SpoutStyle) {
    if (!spout) return;
    const defaults = STYLE_DEFAULTS[style] ?? {};
    setSpout(scaleSpoutToVessel({ ...spout, ...defaults, style }, vesselHeight));
  }

  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-secondary)]">
        Spout
      </h3>
      <Checkbox
        label="Enable spout"
        checked={enabled}
        onChange={(checked) => setSpout(checked ? scaleSpoutToVessel(DEFAULT_SPOUT, vesselHeight) : null)}
      />
      {spout && (
        <>
          <button
            type="button"
            onClick={suggestPlacement}
            className="text-[11px] px-2 py-1 font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] hover:text-[var(--text)] border border-[var(--border)] rounded-sm cursor-pointer transition-colors"
          >
            Suggest placement
          </button>
          <Slider
            label="Fill level"
            value={fillLevel}
            min={0}
            max={1}
            step={0.05}
            unit="%"
            formatValue={(v) => `${Math.round(v * 100)}%`}
            onChange={setFillLevel}
          />
          <InfoDisclosure>
            <p className="mb-1.5">
              <strong>Robin Hopper&apos;s center-of-gravity rule</strong> (from <em>Functional Pottery</em>):
            </p>
            <p className="mb-1.5">
              The spout should exit perpendicular to the line from the handle grip
              through the vessel&apos;s CG. The CG combines clay mass and liquid
              fill at the set fill level. Different fill levels produce different
              optimal spout angles.
            </p>
            <p className="text-[10px] opacity-70">
              Adjust fill level to match how full the vessel typically is before
              pouring. The spout is constrained to stay above 65% of vessel height
              to prevent leaking when slightly tilted.
            </p>
          </InfoDisclosure>
          <select
            value={spout.style}
            onChange={(e) => onStyleChange(e.target.value as SpoutStyle)}
            className="w-full px-2 py-1.5 text-[13px] font-[family-name:var(--font-ibm-plex-mono)] bg-[var(--surface)] border border-[var(--border)] rounded-sm text-[var(--text-primary)] outline-none cursor-pointer"
          >
            {SPOUT_CATEGORIES.map((cat) => (
              <optgroup key={cat.label} label={cat.label}>
                {cat.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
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
          <Checkbox
            label="Customize profile"
            checked={spout.customOuterPath != null}
            onChange={(checked) => {
              if (checked) {
                // Compute actual wall radius and attachment height
                let outerWall: ProfilePoint[] = [];
                try { outerWall = resolveOuterWall(design); } catch { /* fallback */ }
                const topY = outerWall.length > 0 ? outerWall[outerWall.length - 1][1] : 100;
                const attachY = spout.attachHeightNorm * topY;
                // Interpolate wall radius at attachment height
                const wallR = outerWall.length > 0
                  ? (() => { const i = outerWall.findIndex(([, h]) => h >= attachY); return i > 0 ? outerWall[i - 1][0] + (outerWall[i][0] - outerWall[i - 1][0]) * ((attachY - outerWall[i - 1][1]) / (outerWall[i][1] - outerWall[i - 1][1])) : outerWall[0][0]; })()
                  : 50;
                const len = spout.lengthMm;
                const angleRad = (spout.angleDeg * Math.PI) / 180;
                const seedPoints: Point[] = [
                  { x: wallR, y: attachY },
                  { x: wallR + len * 0.33 * Math.cos(angleRad), y: attachY + len * 0.33 * Math.sin(angleRad) },
                  { x: wallR + len * 0.66 * Math.cos(angleRad), y: attachY + len * 0.66 * Math.sin(angleRad) },
                  { x: wallR + len * Math.cos(angleRad), y: attachY + len * Math.sin(angleRad) },
                ];
                setSpout({ ...spout, customOuterPath: seedPoints });
              } else {
                setSpout({ ...spout, customOuterPath: undefined });
              }
            }}
          />
          {spout.customOuterPath && (
            <CurveEditor
              points={spout.customOuterPath}
              onChange={(pts) => setSpout({ ...spout, customOuterPath: pts })}
              width={260}
              height={180}
              xLabel="radius (mm)"
              yLabel="height (mm)"
              minPoints={3}
              includeCenterline={false}
            />
          )}
        </>
      )}
    </section>
  );
}
