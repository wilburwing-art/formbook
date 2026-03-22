'use client';

import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { ToggleGroup } from '@/components/ui/toggle-group';
import type {
  PotteryDesign,
  DesignAction,
  HandleStyle,
  HandleComponent,
} from '@/lib/geometry/types';

interface PanelProps {
  design: PotteryDesign;
  dispatch: React.Dispatch<DesignAction>;
}

const handleStyleOptions: { value: HandleStyle; label: string }[] = [
  { value: 'pulled', label: 'Pulled' },
  { value: 'slab', label: 'Slab' },
  { value: 'extruded', label: 'Extruded' },
  { value: 'lug', label: 'Lug' },
];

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

export function HandlePanel({ design, dispatch }: PanelProps) {
  const handle = design.handle;
  const enabled = handle != null;

  function setHandle(next: HandleComponent | null) {
    dispatch({ type: 'SET_HANDLE', handle: next });
  }

  function update(updates: Partial<HandleComponent>) {
    if (!handle) return;
    setHandle({ ...handle, ...updates });
  }

  function patchLoop(field: string, value: number) {
    if (!handle) return;
    setHandle({
      ...handle,
      loopParams: {
        projectionMm: handle.loopParams?.projectionMm ?? 25,
        widthMm: handle.loopParams?.widthMm ?? 15,
        thicknessMm: handle.loopParams?.thicknessMm ?? 8,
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
    const base: HandleComponent = {
      ...handle,
      style,
    };
    if (style === 'lug') {
      base.loopParams = undefined;
      base.lugParams = {
        projectionMm: 15,
        widthMm: 25,
        thicknessMm: 6,
      };
      base.attachTop = 0.55;
      base.attachBottom = 0.45;
    } else {
      base.lugParams = undefined;
      const styleDefaults: Record<string, { projectionMm: number; thicknessMm: number; attachTop: number; attachBottom: number }> = {
        pulled: { projectionMm: 30, thicknessMm: 10, attachTop: 0.85, attachBottom: 0.30 },
        slab: { projectionMm: 25, thicknessMm: 5, attachTop: 0.80, attachBottom: 0.30 },
        extruded: { projectionMm: 25, thicknessMm: 8, attachTop: 0.85, attachBottom: 0.30 },
      };
      const defaults = styleDefaults[style] ?? styleDefaults.pulled;
      base.loopParams = {
        projectionMm: defaults.projectionMm,
        widthMm: handle.loopParams?.widthMm ?? 15,
        thicknessMm: defaults.thicknessMm,
      };
      base.attachTop = defaults.attachTop;
      base.attachBottom = defaults.attachBottom;
    }
    setHandle(base);
  }

  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-secondary)]">
        Handle
      </h3>
      <Checkbox
        label="Enable handle"
        checked={enabled}
        onChange={(checked) => setHandle(checked ? DEFAULT_HANDLE : null)}
      />
      {handle && (
        <>
          <ToggleGroup
            options={handleStyleOptions}
            value={handle.style}
            onChange={onStyleChange}
          />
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
          {handle.style !== 'lug' && (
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
            </>
          )}
          {handle.style === 'lug' && (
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
        </>
      )}
    </section>
  );
}
