'use client';

import { useMemo, useRef, useState, useEffect, useCallback } from 'react';
import { Drawer } from 'vaul';
import { useDesign } from '@/hooks/use-design';
import type { ProfilePoint, PotteryDesign } from '@/lib/geometry/types';
import { PROFILES, validateCustomPoints } from '@/lib/geometry/profiles';
import { ToggleGroup } from '@/components/ui/toggle-group';
import { UnitFormatContext } from '@/components/ui/slider';
import { ViewSwitcher } from './view-switcher';
import { StatsBar } from './stats-bar';
import { ExportBar } from './export-bar';
import { ParameterPanel } from './parameter-panel';
import { ComposedPage } from './renderers/composed-page';
import { CrossSection } from './renderers/cross-section';
import { IsometricView } from './renderers/isometric-view';
import { ElevationView } from './renderers/elevation-view';
import { DetailView } from './renderers/detail-view';

const UNIT_OPTIONS: { value: 'mm' | 'in'; label: string }[] = [
  { value: 'mm', label: 'mm' },
  { value: 'in', label: 'in' },
];

const ZOOM_MIN = 0.5;
const ZOOM_MAX = 3;
const ZOOM_STEP = 0.1;

function useContainerSize(ref: React.RefObject<HTMLDivElement | null>): { width: number; height: number } {
  const [size, setSize] = useState({ width: 500, height: 600 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const measure = () => {
      // Use the container's CSS layout size (not affected by scrollable content)
      const w = Math.max(el.clientWidth - 32, 200);
      const h = Math.max(el.clientHeight - 32, 200);
      setSize((prev) => {
        if (prev.width === w && prev.height === h) return prev;
        return { width: w, height: h };
      });
    };

    measure();

    // Only re-measure on window resize, not on content changes (avoids loops)
    let raf = 0;
    const onResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(raf);
    };
  }, [ref]);

  return size;
}

interface DesignWorkspaceProps {
  initialDesign?: PotteryDesign;
}

export function DesignWorkspace({ initialDesign }: DesignWorkspaceProps) {
  const {
    design,
    dispatch,
    assembly,
    volumes,
    units,
    setUnits,
    fmt,
    showDims,
    setShowDims,
    activeView,
    setActiveView,
    saveEntry,
    isSaving,
    hasUnsavedChanges,
    exportComposedPng,
    exportComposedSvg,
    exportRibTool,
    exportPrint,
    isAuthenticated,
    saveError,
    isPublic,
    togglePublic,
  } = useDesign(initialDesign);

  const canvasRef = useRef<HTMLDivElement>(null);
  const containerSize = useContainerSize(canvasRef);
  const [zoom, setZoom] = useState(1);
  const [exploded, setExploded] = useState(false);
  const [showShrinkage, setShowShrinkage] = useState(false);

  // Ctrl+scroll wheel zoom
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      setZoom((z) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z - e.deltaY * 0.002)));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);


  const profile = useMemo((): ProfilePoint[] => {
    // Use customPoints whenever available — matches assembly's resolveOuterWall logic
    if (design.vessel.customPoints && design.vessel.customPoints.length >= 3) {
      return design.vessel.customPoints.map((p): ProfilePoint => [p.x, p.y]);
    }
    const data = PROFILES[design.vessel.profileKey];
    if (!data) return [];
    return data.outer.map((p): ProfilePoint => [p[0], p[1]]);
  }, [design.vessel.profileKey, design.vessel.customPoints]);

  const validationWarning = useMemo((): string | undefined => {
    if (!design.vessel.customPoints || design.vessel.customPoints.length < 3) return undefined;
    const pts: [number, number][] = design.vessel.customPoints.map((p) => [p.x, p.y]);
    const result = validateCustomPoints(pts);
    if (result.valid) return undefined;
    switch (result.error) {
      case 'too_few_points': return 'Need at least 3 profile points';
      case 'self_intersecting': return 'Profile self-intersects (heights must increase)';
      case 'negative_wall_thickness': return 'Wall thickness too large for this profile';
      default: return 'Invalid profile';
    }
  }, [design.vessel.profileKey, design.vessel.customPoints]);

  return (
    <UnitFormatContext.Provider value={fmt}>
    <div className="flex flex-col h-full">
      {/* Stats bar */}
      <StatsBar volumes={volumes} validationWarning={validationWarning} />

      {/* Main content */}
      <div className="flex flex-1 min-h-0">
        {/* Parameter panel — sidebar on md+ */}
        <div className="hidden md:flex md:w-[280px] md:border-r md:border-[var(--border)] md:bg-[var(--surface)]" data-print-hide>
          <ParameterPanel design={design} dispatch={dispatch} className="w-full" />
        </div>

        {/* Viewport */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Name + view switcher + toolbar */}
          <div className="border-b border-[var(--border)]" data-print-hide>
            {/* Row 1: name + view tabs (stable positions) */}
            <div className="flex items-center gap-3 px-4 py-2">
              <input
                type="text"
                value={design.meta.name}
                onChange={(e) => dispatch({ type: 'SET_NAME', name: e.target.value })}
                placeholder="Untitled"
                className="shrink-0 max-w-[200px] bg-transparent text-[13px] font-[family-name:var(--font-fraunces)] text-[var(--text)] border-b border-transparent hover:border-[var(--ink-faint)] focus:border-[var(--ink)] focus:outline-none transition-colors"
              />
              <div className="flex-1 flex justify-center">
                <ViewSwitcher activeView={activeView} setActiveView={setActiveView} assembly={assembly} />
              </div>
              <div className="shrink-0 hidden md:flex items-center gap-2">
                <ToggleGroup options={UNIT_OPTIONS} value={units} onChange={setUnits} />
              </div>
            </div>
            {/* Row 2: contextual toolbar (doesn't affect tab positions) */}
            <div className="hidden md:flex items-center justify-end gap-2 px-4 pb-2">
              <button
                onClick={() => setShowDims(!showDims)}
                className={`text-[10px] px-2.5 py-1 font-[family-name:var(--font-ibm-plex-mono)] border border-[var(--border)] rounded-sm transition-colors cursor-pointer ${
                  showDims
                    ? 'bg-[var(--ink)] text-[var(--paper)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--border)]'
                }`}
              >
                Dims
              </button>
              <button
                onClick={() => setShowShrinkage(!showShrinkage)}
                className={`text-[10px] px-2.5 py-1 font-[family-name:var(--font-ibm-plex-mono)] border border-[var(--border)] rounded-sm transition-colors cursor-pointer ${
                  showShrinkage
                    ? 'bg-[var(--ink)] text-[var(--paper)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--border)]'
                }`}
              >
                Shrink
              </button>
              <button
                onClick={() => setExploded(!exploded)}
                className={`text-[10px] px-2.5 py-1 font-[family-name:var(--font-ibm-plex-mono)] border border-[var(--border)] rounded-sm transition-colors cursor-pointer ${
                  exploded
                    ? 'bg-[var(--ink)] text-[var(--paper)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--border)]'
                }`}
              >
                Exploded
              </button>
              <div className="flex items-center gap-1 ml-1">
                <button
                  onClick={() => setZoom((z) => Math.max(ZOOM_MIN, z - ZOOM_STEP))}
                  className="text-[10px] w-6 h-6 flex items-center justify-center font-[family-name:var(--font-ibm-plex-mono)] border border-[var(--border)] rounded-sm text-[var(--text-secondary)] hover:bg-[var(--border)] cursor-pointer"
                >
                  −
                </button>
                <button
                  onClick={() => setZoom(1)}
                  className="text-[9px] px-1.5 h-6 flex items-center justify-center font-[family-name:var(--font-ibm-plex-mono)] border border-[var(--border)] rounded-sm text-[var(--text-secondary)] hover:bg-[var(--border)] cursor-pointer min-w-[40px]"
                >
                  {Math.round(zoom * 100)}%
                </button>
                <button
                  onClick={() => setZoom((z) => Math.min(ZOOM_MAX, z + ZOOM_STEP))}
                  className="text-[10px] w-6 h-6 flex items-center justify-center font-[family-name:var(--font-ibm-plex-mono)] border border-[var(--border)] rounded-sm text-[var(--text-secondary)] hover:bg-[var(--border)] cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Canvas area — pb-28 on mobile to clear the fixed bottom bar */}
          <div ref={canvasRef} className="flex-1 overflow-auto flex items-start justify-center p-4 pb-28 md:pb-4 bg-[var(--paper-warm)]">
            <div style={{ transform: `scale(${zoom})`, transformOrigin: 'top center', transition: 'transform 0.1s ease-out' }}>
              {activeView === 'composed' && (
                <ComposedPage
                  assembly={assembly}
                  design={design}
                  volumes={volumes}
                  profile={profile}
                  formatDim={fmt}
                  onPlateClick={setActiveView}
                />
              )}
              {activeView === 'cross-section' && (
                <CrossSection
                  assembly={assembly}
                  rimTypeKey={design.rim.typeKey}
                  wallThickness={design.vessel.wallThicknessMm}
                  rimLipHeight={design.rim.lipHeightMm}
                  rimOverhang={design.rim.overHangMm}
                  perforations={design.vessel.perforations}
                  showDims={showDims}
                  showShrinkage={showShrinkage}
                  shrinkage={design.clayBody.shrinkage}
                  formatDim={fmt}
                  width={containerSize.width}
                  height={containerSize.height}
                />
              )}
              {activeView === 'isometric' && (
                <IsometricView
                  assembly={assembly}
                  profile={profile}
                  wallThickness={design.vessel.wallThicknessMm}
                  showLid={!!design.lid}
                  exploded={exploded}
                  perforations={design.vessel.perforations}
                  width={containerSize.width}
                  height={containerSize.height}
                />
              )}
              {activeView === 'elevation' && (
                <ElevationView
                  assembly={assembly}
                  profile={profile}
                  wallThickness={design.vessel.wallThicknessMm}
                  showShrinkage={showShrinkage}
                  shrinkage={design.clayBody.shrinkage}
                  formatDim={fmt}
                  width={containerSize.width}
                  height={containerSize.height}
                />
              )}
              {(activeView === 'rim-detail' || activeView === 'foot-detail' || activeView === 'lid-detail' || activeView === 'handle-detail') && (
                <DetailView
                  assembly={assembly}
                  region={activeView === 'rim-detail' ? 'rim' : activeView === 'foot-detail' ? 'foot' : activeView === 'lid-detail' ? 'lid' : 'handle'}
                  rimTypeKey={design.rim.typeKey}
                  wallThickness={design.vessel.wallThicknessMm}
                  rimLipHeight={design.rim.lipHeightMm}
                  rimOverhang={design.rim.overHangMm}
                  formatDim={fmt}
                  width={containerSize.width}
                  height={containerSize.height}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Export bar — desktop only (mobile gets it in the bottom sheet trigger) */}
      <div className="hidden md:block">
        <ExportBar
          onSave={saveEntry}
          onExportSvg={exportComposedSvg}
          onExportPng={exportComposedPng}
          onExportRib={exportRibTool}
          onPrint={exportPrint}
          isSaving={isSaving}
          hasUnsavedChanges={hasUnsavedChanges}
          isAuthenticated={isAuthenticated}
          saveError={saveError}
          isPublic={isPublic}
          onTogglePublic={togglePublic}
          hasSavedEntry={!!design.id}
        />
      </div>

      {/* Mobile fixed bottom bar: export actions + drawer trigger */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-[var(--surface)] border-t border-[var(--border)] z-10" data-print-hide>
        <ExportBar
          onSave={saveEntry}
          onExportSvg={exportComposedSvg}
          onExportPng={exportComposedPng}
          onExportRib={exportRibTool}
          onPrint={exportPrint}
          isSaving={isSaving}
          hasUnsavedChanges={hasUnsavedChanges}
          isAuthenticated={isAuthenticated}
          saveError={saveError}
          isPublic={isPublic}
          onTogglePublic={togglePublic}
          hasSavedEntry={!!design.id}
        />
        <Drawer.Root>
          <Drawer.Trigger className="w-full flex items-center justify-center gap-2 py-2 border-t border-[var(--border)] cursor-pointer">
            <span className="text-[9px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)] uppercase tracking-wide">
              Parameters
            </span>
            <svg width="10" height="6" viewBox="0 0 10 6" className="text-[var(--text-muted)]">
              <path d="M1 5L5 1L9 5" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Drawer.Trigger>
          <Drawer.Portal>
            <Drawer.Overlay className="fixed inset-0 bg-black/40 z-20" />
            <Drawer.Content className="fixed bottom-0 left-0 right-0 bg-[var(--surface)] border-t border-[var(--border)] rounded-t-lg z-30" style={{ maxHeight: '70vh' }}>
              <Drawer.Title className="sr-only">Parameters</Drawer.Title>
              <div className="flex justify-center py-3">
                <div className="w-10 h-1 rounded-full bg-[var(--ink-faint)]" />
              </div>
              <div className="overflow-y-auto pb-8" style={{ maxHeight: 'calc(70vh - 40px)' }}>
                <ParameterPanel design={design} dispatch={dispatch} />
              </div>
            </Drawer.Content>
          </Drawer.Portal>
        </Drawer.Root>
      </div>
    </div>
    </UnitFormatContext.Provider>
  );
}
