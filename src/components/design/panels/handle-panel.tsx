'use client';

import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { InfoDisclosure } from '@/components/ui/info-disclosure';
import { CurveEditor } from '@/components/design/curve-editor';
import { resolveOuterWall } from '@/lib/geometry/assembly';
import { computeBalance, applySuggestedHandle } from '@/lib/geometry/balance';
import { computeFilledCG } from '@/lib/geometry/volumes';
import { useInsights } from '@/lib/insights/insights-context';
import type {
  PotteryDesign,
  DesignAction,
  HandleStyle,
  HandleComponent,
  HandleCrossSection,
  Point,
  ProfilePoint,
} from '@/lib/geometry/types';

interface PanelProps {
  design: PotteryDesign;
  dispatch: React.Dispatch<DesignAction>;
}

const HANDLE_CATEGORIES: { label: string; options: { value: HandleStyle; label: string }[] }[] = [
  {
    label: 'Loop',
    options: [
      { value: 'pulled', label: 'Pulled' },
      { value: 'slab', label: 'Slab' },
      { value: 'extruded', label: 'Extruded' },
      { value: 's-curve', label: 'S-Curve' },
      { value: 'd-handle', label: 'D-Handle' },
    ],
  },
  {
    label: 'Ear',
    options: [
      { value: 'ear', label: 'Ear' },
      { value: 'volute', label: 'Volute' },
    ],
  },
  {
    label: 'Strap',
    options: [
      { value: 'wide-strap', label: 'Wide Strap' },
      { value: 'narrow-strap', label: 'Narrow Strap' },
    ],
  },
  {
    label: 'Lug',
    options: [
      { value: 'lug', label: 'Horizontal Lug' },
      { value: 'tab-lug', label: 'Tab Lug' },
      { value: 'vertical-lug', label: 'Vertical Lug' },
    ],
  },
  {
    label: 'Bail / Bridge',
    options: [
      { value: 'bail', label: 'Overhead Bail' },
      { value: 'bridge', label: 'Low Bridge' },
    ],
  },
];

const LUG_PARAM_STYLES: Set<HandleStyle> = new Set([
  'lug', 'tab-lug', 'vertical-lug', 'bail', 'bridge',
]);

const DEFAULT_HANDLE: HandleComponent = {
  style: 'pulled',
  attachTop: 0.85,
  attachBottom: 0.3,
  loopParams: {
    projectionMm: 30,
    widthMm: 15,
    thicknessMm: 10,
  },
};

const STYLE_DEFAULTS: Record<string, {
  projectionMm: number;
  thicknessMm: number;
  attachTop: number;
  attachBottom: number;
}> = {
  pulled: { projectionMm: 30, thicknessMm: 10, attachTop: 0.85, attachBottom: 0.30 },
  slab: { projectionMm: 25, thicknessMm: 5, attachTop: 0.80, attachBottom: 0.30 },
  extruded: { projectionMm: 25, thicknessMm: 8, attachTop: 0.85, attachBottom: 0.30 },
  's-curve': { projectionMm: 30, thicknessMm: 8, attachTop: 0.85, attachBottom: 0.25 },
  ear: { projectionMm: 15, thicknessMm: 6, attachTop: 0.75, attachBottom: 0.45 },
  volute: { projectionMm: 25, thicknessMm: 8, attachTop: 0.80, attachBottom: 0.30 },
  'wide-strap': { projectionMm: 30, thicknessMm: 8, attachTop: 0.85, attachBottom: 0.30 },
  'narrow-strap': { projectionMm: 20, thicknessMm: 5, attachTop: 0.80, attachBottom: 0.35 },
  'd-handle': { projectionMm: 25, thicknessMm: 8, attachTop: 0.80, attachBottom: 0.30 },
  lug: { projectionMm: 15, thicknessMm: 6, attachTop: 0.55, attachBottom: 0.45 },
  'tab-lug': { projectionMm: 12, thicknessMm: 5, attachTop: 0.95, attachBottom: 0.85 },
  'vertical-lug': { projectionMm: 15, thicknessMm: 6, attachTop: 0.65, attachBottom: 0.35 },
  bail: { projectionMm: 25, thicknessMm: 6, attachTop: 0.95, attachBottom: 0.90 },
  bridge: { projectionMm: 15, thicknessMm: 5, attachTop: 0.95, attachBottom: 0.90 },
};

export function HandlePanel({ design, dispatch }: PanelProps) {
  const { fillLevel, setFillLevel } = useInsights();
  const handle = design.handle;
  const enabled = handle != null;

  function setHandle(next: HandleComponent | null) {
    dispatch({ type: 'SET_HANDLE', handle: next });
  }

  function suggestPlacement() {
    if (!handle) return;
    // Use a rough CG estimate for the suggestion — the precise CG
    // is computed in the insights system, but this only needs to be
    // close enough for a starting placement.
    const heightMm = design.vessel.heightMm;
    const cgEstimate = heightMm * 0.45;
    const suggestion = computeBalance(design, cgEstimate);
    if (!suggestion?.handle) return;
    setHandle(applySuggestedHandle(handle, suggestion.handle));
  }

  function update(updates: Partial<HandleComponent>) {
    if (!handle) return;
    setHandle({ ...handle, ...updates });
  }

  function patchLoop(field: string, value: number | string) {
    if (!handle) return;
    setHandle({
      ...handle,
      loopParams: {
        projectionMm: handle.loopParams?.projectionMm ?? 25,
        widthMm: handle.loopParams?.widthMm ?? 15,
        thicknessMm: handle.loopParams?.thicknessMm ?? 8,
        ...handle.loopParams,
        [field]: value,
      },
    });
  }

  function patchLug(field: string, value: number) {
    if (!handle) return;
    setHandle({
      ...handle,
      lugParams: {
        projectionMm: handle.lugParams?.projectionMm ?? 15,
        widthMm: handle.lugParams?.widthMm ?? 25,
        thicknessMm: handle.lugParams?.thicknessMm ?? 6,
        [field]: value,
      },
    });
  }

  function onStyleChange(style: HandleStyle) {
    if (!handle) return;
    const defaults = STYLE_DEFAULTS[style] ?? STYLE_DEFAULTS.pulled;
    const base: HandleComponent = {
      ...handle,
      style,
      attachTop: defaults.attachTop,
      attachBottom: defaults.attachBottom,
    };
    if (LUG_PARAM_STYLES.has(style)) {
      base.loopParams = undefined;
      base.lugParams = {
        projectionMm: defaults.projectionMm,
        widthMm: handle.lugParams?.widthMm ?? 25,
        thicknessMm: defaults.thicknessMm,
      };
    } else {
      base.lugParams = undefined;
      base.loopParams = {
        projectionMm: defaults.projectionMm,
        widthMm: handle.loopParams?.widthMm ?? 15,
        thicknessMm: defaults.thicknessMm,
      };
    }
    setHandle(base);
  }

  const usesLugParams = handle && LUG_PARAM_STYLES.has(handle.style);

  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-secondary)]">
        Handle
      </h3>
      <Checkbox
        label="Enable handle"
        checked={enabled}
        onChange={(checked) => setHandle(checked ? DEFAULT_HANDLE : null)}
      />
      {handle && (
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
              Find the center of gravity, then draw a line from the center of the
              handle through the CG to the far side of the pot. The spout should exit
              at right angles to this line for efficient leverage and easy pouring.
            </p>
            <p className="mb-1.5">
              The CG is computed from both clay mass and liquid fill. Hopper&apos;s rule
              is about pouring, so the default uses 75% fill — the typical level
              before a pour begins. A full pitcher has a higher CG than an empty one,
              which changes handle and spout geometry.
            </p>
            <p className="mb-1.5">
              The handle&apos;s own mass shifts the CG slightly off the centerline
              (toward the handle). This off-axis shift is included in the lever line
              calculation.
            </p>
            <p className="mb-1.5">
              Toggle &ldquo;Balance&rdquo; in the toolbar to see the CG point, lever
              line, and 90° perpendicular in the cross-section view. Use
              &ldquo;Suggest placement&rdquo; to apply the computed values, then
              adjust from there.
            </p>
            <p className="text-[10px] opacity-70">
              The suggestion is a starting point. Vessel shape matters — a tall
              cylinder, a squat bowl, and a belly pot each produce different CG
              positions and different suggestions.
            </p>
          </InfoDisclosure>
          <select
            value={handle.style}
            onChange={(e) => onStyleChange(e.target.value as HandleStyle)}
            className="w-full px-2 py-1.5 text-[13px] font-[family-name:var(--font-ibm-plex-mono)] bg-[var(--surface)] border border-[var(--border)] rounded-sm text-[var(--text-primary)] outline-none cursor-pointer"
          >
            {HANDLE_CATEGORIES.map((cat) => (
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
            label="Attach top"
            value={handle.attachTop}
            min={0}
            max={1}
            step={0.05}
            unit=""
            onChange={(v) => update({ attachTop: v })}
          />
          <Slider
            label="Attach bottom"
            value={handle.attachBottom}
            min={0}
            max={1}
            step={0.05}
            unit=""
            onChange={(v) => update({ attachBottom: v })}
          />
          {!usesLugParams && (
            <>
              <Slider
                label="Projection"
                value={handle.loopParams?.projectionMm ?? 25}
                min={10}
                max={50}
                onChange={(v) => patchLoop('projectionMm', v)}
              />
              <Slider
                label="Width"
                value={handle.loopParams?.widthMm ?? 15}
                min={5}
                max={30}
                onChange={(v) => patchLoop('widthMm', v)}
              />
              <Slider
                label="Thickness"
                value={handle.loopParams?.thicknessMm ?? 8}
                min={3}
                max={15}
                step={0.5}
                onChange={(v) => patchLoop('thicknessMm', v)}
              />
              <div className="flex flex-col gap-1">
                <span className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]">
                  Cross-section
                </span>
                <div className="flex gap-1">
                  {(['round', 'oval', 'flat', 'D-section'] as HandleCrossSection[]).map((cs) => (
                    <button
                      key={cs}
                      onClick={() => patchLoop('crossSection', cs)}
                      className={`text-[11px] px-1.5 py-0.5 rounded-sm font-[family-name:var(--font-ibm-plex-mono)] cursor-pointer transition-colors ${
                        (handle.loopParams?.crossSection ?? 'oval') === cs
                          ? 'bg-[var(--ink)] text-[var(--paper)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                      }`}
                    >
                      {cs}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
          {usesLugParams && (
            <>
              <Slider
                label="Projection"
                value={handle.lugParams?.projectionMm ?? 15}
                min={5}
                max={30}
                onChange={(v) => patchLug('projectionMm', v)}
              />
              <Slider
                label="Width"
                value={handle.lugParams?.widthMm ?? 25}
                min={10}
                max={40}
                onChange={(v) => patchLug('widthMm', v)}
              />
              <Slider
                label="Thickness"
                value={handle.lugParams?.thicknessMm ?? 6}
                min={3}
                max={12}
                step={0.5}
                onChange={(v) => patchLug('thicknessMm', v)}
              />
            </>
          )}
          <Checkbox
            label="Customize profile"
            checked={handle.customOuterPoints != null}
            onChange={(checked) => {
              if (checked) {
                // Seed with control points using actual wall radii and heights
                let outerWall: ProfilePoint[] = [];
                try { outerWall = resolveOuterWall(design); } catch { /* use fallback */ }
                const topY = outerWall.length > 0 ? outerWall[outerWall.length - 1][1] : 100;
                const attachTopMm = handle.attachTop * topY;
                const attachBotMm = handle.attachBottom * topY;
                // Interpolate wall radius at attachment heights
                const wallRTop = outerWall.length > 0
                  ? (() => { const i = outerWall.findIndex(([, h]) => h >= attachTopMm); return i > 0 ? outerWall[i - 1][0] + (outerWall[i][0] - outerWall[i - 1][0]) * ((attachTopMm - outerWall[i - 1][1]) / (outerWall[i][1] - outerWall[i - 1][1])) : outerWall[0][0]; })()
                  : 50;
                const wallRBot = outerWall.length > 0
                  ? (() => { const i = outerWall.findIndex(([, h]) => h >= attachBotMm); return i > 0 ? outerWall[i - 1][0] + (outerWall[i][0] - outerWall[i - 1][0]) * ((attachBotMm - outerWall[i - 1][1]) / (outerWall[i][1] - outerWall[i - 1][1])) : outerWall[0][0]; })()
                  : 50;
                const proj = (handle.loopParams?.projectionMm ?? handle.lugParams?.projectionMm ?? 25);
                const mid = (attachTopMm + attachBotMm) / 2;
                const seedPoints: Point[] = [
                  { x: wallRTop, y: attachTopMm },
                  { x: wallRTop + proj * 0.5, y: attachTopMm - (attachTopMm - attachBotMm) * 0.05 },
                  { x: wallRTop + proj, y: mid },
                  { x: wallRBot + proj * 0.5, y: attachBotMm + (attachTopMm - attachBotMm) * 0.05 },
                  { x: wallRBot, y: attachBotMm },
                ];
                update({ customOuterPoints: seedPoints });
              } else {
                update({ customOuterPoints: undefined });
              }
            }}
          />
          {handle.customOuterPoints && (
            <CurveEditor
              points={handle.customOuterPoints}
              onChange={(pts) => update({ customOuterPoints: pts })}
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
