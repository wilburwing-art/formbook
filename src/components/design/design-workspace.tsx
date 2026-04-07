'use client';

import { useMemo, useRef, useState, useEffect, useCallback } from 'react';
import { Drawer } from 'vaul';
import { useDesign } from '@/hooks/use-design';
import type { ProfilePoint, PotteryDesign } from '@/lib/geometry/types';
import { PROFILES, validateCustomPoints } from '@/lib/geometry/profiles';
import { resolveOuterWall } from '@/lib/geometry/assembly';
import { INSIGHT_RULES } from '@/lib/insights/registry';
import { computeAllInsights } from '@/lib/insights/compute-insights';
import { InsightsContext } from '@/lib/insights/insights-context';
import type { InsightInput } from '@/lib/insights/types';
import { ToggleGroup } from '@/components/ui/toggle-group';
import { UnitFormatContext } from '@/components/ui/slider';
import { DETAIL_VIEWS } from '@/lib/views';
import { ViewSwitcher } from './view-switcher';
import { StatsBar } from './stats-bar';
import { ExportBar } from './export-bar';
import { ParameterPanel } from './parameter-panel';
import { ComposedPage } from './renderers/composed-page';
import { CrossSection } from './renderers/cross-section';
import { IsometricView } from './renderers/isometric-view';
import { ElevationView } from './renderers/elevation-view';
import { DetailView } from './renderers/detail-view';
import { RibSilhouette } from './renderers/rib-silhouette';
import { PlanView } from './renderers/plan-view';
import { SurfaceView } from './renderers/surface-view';
import { ComparativeView } from './renderers/comparative-view';
import { BowlRendered } from './renderers/bowl-rendered';
import { GLAZES, type GlazeData } from '@/lib/geometry/glazes';

const UNIT_OPTIONS: { value: 'mm' | 'in'; label: string }[] = [
  { value: 'mm', label: 'mm' },
  { value: 'in', label: 'in' },
];

const ZOOM_MIN = 0.5;
const ZOOM_MAX = 3;
const ZOOM_STEP = 0.1;

function useContainerSize(ref: React.RefObject<HTMLDivElement | null>): { width: number; height: number } {
  const [size, setSize] = useState({ width: 500, height: 600 });
  const prevRef = useRef<{ w: number; h: number } | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let timer: ReturnType<typeof setTimeout> | null = null;

    const measure = () => {
      const w = Math.max(el.clientWidth - 32, 200);
      const h = Math.max(el.clientHeight - 32, 200);

      // Detect scrollbar oscillation: if the value bounces back to a
      // previously seen measurement, settle on the smaller dimension
      // to keep the scrollbar visible and break the loop.
      const prev = prevRef.current;
      const stableW = prev && Math.abs(prev.w - w) > 2 && Math.abs(prev.w - w) < 25
        ? Math.min(prev.w, w)
        : w;
      const stableH = prev && Math.abs(prev.h - h) > 2 && Math.abs(prev.h - h) < 25
        ? Math.min(prev.h, h)
        : h;
      prevRef.current = { w: stableW, h: stableH };

      setSize((s) => {
        if (s.width === stableW && s.height === stableH) return s;
        return { width: stableW, height: stableH };
      });
    };

    measure();

    const ro = new ResizeObserver(() => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(measure, 100);
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      if (timer) clearTimeout(timer);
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
    needsRib,
    exportRibTool,
    exportSTL,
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

  // ---- Insights system ----
  const [enabledRuleIds, setEnabledRuleIds] = useState<Set<string>>(
    () => new Set(INSIGHT_RULES.filter(r => r.defaultEnabled).map(r => r.id)),
  );
  const [fillLevel, setFillLevel] = useState(0.75);
  const insightInput = useMemo((): InsightInput | null => {
    const primary = assembly.profiles[0];
    if (!primary) return null;
    let outerWall: ProfilePoint[];
    try { outerWall = resolveOuterWall(design); } catch { return null; }
    return {
      design,
      assembly,
      volumes,
      outerWall,
      innerWall: primary.innerWall,
      fillLevel,
    };
  }, [design, assembly, volumes, fillLevel]);
  const insights = useMemo(
    () => computeAllInsights(insightInput, enabledRuleIds, INSIGHT_RULES),
    [insightInput, enabledRuleIds],
  );
  const insightsCtx = useMemo(() => ({
    insights,
    enabledRuleIds,
    toggleRule: (id: string) => setEnabledRuleIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    }),
    rules: INSIGHT_RULES,
    fillLevel,
    setFillLevel,
  }), [insights, enabledRuleIds, fillLevel]);
  const [selectedGlazeKey, setSelectedGlazeKey] = useState<string | null>(null);
  const [renderedMonochrome, setRenderedMonochrome] = useState(false);
  const [ghostProfileKey, setGhostProfileKey] = useState<string | null>(null);

  // Dev hook: expose dispatch for Playwright-driven automation
  const designRef = useRef(design);
  designRef.current = design;

  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') return;
    const w = window as Window & {
      __formbook_dispatch?: typeof dispatch;
      __formbook_design?: () => typeof design;
      __formbook_setView?: typeof setActiveView;
    };
    w.__formbook_dispatch = dispatch;
    w.__formbook_design = () => designRef.current;
    w.__formbook_setView = setActiveView;
    return () => {
      delete w.__formbook_dispatch;
      delete w.__formbook_design;
      delete w.__formbook_setView;
    };
  }, [dispatch, setActiveView]);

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
    try {
      return resolveOuterWall(design);
    } catch {
      return [];
    }
  }, [design.vessel.profileKey, design.vessel.customPoints, design.vessel.heightMm, design.vessel.rimDiameterMm, design.vessel.floorThicknessMm, design.foot.heightMm, design.foot.diameterMm]);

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
    <InsightsContext.Provider value={insightsCtx}>
    <UnitFormatContext.Provider value={fmt}>
    <div className="flex flex-col h-full">
      {/* Stats bar */}
      <StatsBar volumes={volumes} validationWarning={validationWarning} design={design} />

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
                className="shrink-0 max-w-[200px] bg-transparent text-base font-[family-name:var(--font-fraunces)] text-[var(--text)] border-b border-transparent hover:border-[var(--ink-faint)] focus:border-[var(--ink)] focus:outline-none transition-colors"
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
                className={`text-[13px] px-3 py-1.5 font-[family-name:var(--font-ibm-plex-mono)] border border-[var(--border)] rounded-sm transition-colors cursor-pointer ${
                  showDims
                    ? 'bg-[var(--ink)] text-[var(--paper)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--border)]'
                }`}
              >
                Dims
              </button>
              <button
                onClick={() => setShowShrinkage(!showShrinkage)}
                className={`text-[13px] px-3 py-1.5 font-[family-name:var(--font-ibm-plex-mono)] border border-[var(--border)] rounded-sm transition-colors cursor-pointer ${
                  showShrinkage
                    ? 'bg-[var(--ink)] text-[var(--paper)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--border)]'
                }`}
              >
                Shrink
              </button>
              <button
                onClick={() => setExploded(!exploded)}
                className={`text-[13px] px-3 py-1.5 font-[family-name:var(--font-ibm-plex-mono)] border border-[var(--border)] rounded-sm transition-colors cursor-pointer ${
                  exploded
                    ? 'bg-[var(--ink)] text-[var(--paper)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--border)]'
                }`}
              >
                Exploded
              </button>
              <button
                onClick={() => insightsCtx.toggleRule('balance')}
                className={`text-[13px] px-3 py-1.5 font-[family-name:var(--font-ibm-plex-mono)] border border-[var(--border)] rounded-sm transition-colors cursor-pointer ${
                  enabledRuleIds.has('balance')
                    ? 'bg-[var(--ink)] text-[var(--paper)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--border)]'
                }`}
              >
                Balance
              </button>
              <div className="flex items-center gap-1 ml-1">
                <button
                  onClick={() => setZoom((z) => Math.max(ZOOM_MIN, z - ZOOM_STEP))}
                  className="text-[13px] w-7 h-7 flex items-center justify-center font-[family-name:var(--font-ibm-plex-mono)] border border-[var(--border)] rounded-sm text-[var(--text-secondary)] hover:bg-[var(--border)] cursor-pointer"
                >
                  −
                </button>
                <button
                  onClick={() => setZoom(1)}
                  className="text-xs px-2 h-7 flex items-center justify-center font-[family-name:var(--font-ibm-plex-mono)] border border-[var(--border)] rounded-sm text-[var(--text-secondary)] hover:bg-[var(--border)] cursor-pointer min-w-[44px]"
                >
                  {Math.round(zoom * 100)}%
                </button>
                <button
                  onClick={() => setZoom((z) => Math.min(ZOOM_MAX, z + ZOOM_STEP))}
                  className="text-[13px] w-7 h-7 flex items-center justify-center font-[family-name:var(--font-ibm-plex-mono)] border border-[var(--border)] rounded-sm text-[var(--text-secondary)] hover:bg-[var(--border)] cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* View renderer */}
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
                  showShrinkage={showShrinkage}
                />
              )}
              {activeView === 'section' && (
                <CrossSection
                  assembly={assembly}
                  rimTypeKey={design.rim.typeKey}
                  wallThickness={design.vessel.wallThicknessMm}
                  rimLipHeight={design.rim.lipHeightMm}
                  rimOverhang={design.rim.overHangMm}
                  rimFlare={design.rim.flareMm}
                  rimCustomPath={design.rim.customPath}
                  perforations={design.vessel.perforations}
                  showDims={showDims}
                  showShrinkage={showShrinkage}
                  shrinkage={design.clayBody.shrinkage}
                  formatDim={fmt}
                  width={containerSize.width}
                  height={containerSize.height}
                />
              )}
              {activeView === 'three-quarter' && (
                <IsometricView
                  assembly={assembly}
                  profile={profile}
                  wallThickness={design.vessel.wallThicknessMm}
                  showLid={!!design.lid}
                  exploded={exploded}
                  showShrinkage={showShrinkage}
                  shrinkage={design.clayBody.shrinkage}
                  perforations={design.vessel.perforations}
                  width={containerSize.width}
                  height={containerSize.height}
                />
              )}
              {activeView === 'profile' && (
                <div className="flex flex-col items-center gap-2" style={{ maxWidth: containerSize.width }}>
                  <div className="flex items-center gap-2" data-print-hide>
                    <select
                      value={ghostProfileKey ?? ''}
                      onChange={(e) => setGhostProfileKey(e.target.value || null)}
                      className="text-[11px] px-1.5 py-0.5 font-[family-name:var(--font-ibm-plex-mono)] bg-[var(--surface)] border border-[var(--border)] rounded-sm text-[var(--text-secondary)] outline-none"
                    >
                      <option value="">Compare to...</option>
                      {Object.entries(PROFILES).map(([key, p]) => (
                        <option key={key} value={key}>{p.name}</option>
                      ))}
                    </select>
                    {ghostProfileKey && (
                      <button
                        onClick={() => setGhostProfileKey(null)}
                        className="text-[11px] px-1.5 py-0.5 font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <ElevationView
                    assembly={assembly}
                    profile={profile}
                    wallThickness={design.vessel.wallThicknessMm}
                    showShrinkage={showShrinkage}
                    shrinkage={design.clayBody.shrinkage}
                    showDims={showDims}
                    design={design}
                    volumes={volumes}
                    formatDim={fmt}
                    ghostProfile={ghostProfileKey ? PROFILES[ghostProfileKey]?.outer.map((p): ProfilePoint => [p[0], p[1]]) : undefined}
                    ghostLabel={ghostProfileKey ? PROFILES[ghostProfileKey]?.name : undefined}
                    width={containerSize.width}
                    height={containerSize.height}
                  />
                </div>
              )}
              {activeView === 'rendered' && (() => {
                // Resolve which glaze to preview
                const glazeKeys = design.glazes.length > 0
                  ? design.glazes.map((g) => g.key)
                  : Object.keys(GLAZES).slice(0, 8);
                const activeKey = selectedGlazeKey && (GLAZES[selectedGlazeKey] || design.glazes.some((g) => g.key === selectedGlazeKey))
                  ? selectedGlazeKey
                  : glazeKeys[0];
                const activeGlaze: GlazeData | undefined = GLAZES[activeKey];
                const glazeHex = activeGlaze?.hex || '#8faa7e';

                return (
                  <div className="flex flex-col items-center gap-3" style={{ maxWidth: containerSize.width }}>
                    <BowlRendered
                      assembly={assembly}
                      profile={profile}
                      wallThickness={design.vessel.wallThicknessMm}
                      glazeHex={glazeHex}
                      monochrome={renderedMonochrome}
                      perforations={design.vessel.perforations}
                      width={containerSize.width}
                      height={containerSize.height}
                    />
                    {/* Color / B&W toggle + Glaze swatch picker */}
                    <div className="flex items-center gap-1.5 flex-wrap justify-center">
                      <button
                        onClick={() => setRenderedMonochrome(!renderedMonochrome)}
                        title={renderedMonochrome ? 'Switch to color' : 'Switch to B&W'}
                        className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] px-1.5 py-0.5 rounded border cursor-pointer transition-colors mr-1"
                        style={{
                          borderColor: 'var(--border)',
                          background: renderedMonochrome ? 'var(--ink)' : 'var(--surface)',
                          color: renderedMonochrome ? 'var(--paper)' : 'var(--text-muted)',
                        }}
                      >
                        B&W
                      </button>
                      {!renderedMonochrome && (
                        <>
                          <span className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)] mr-1">glaze</span>
                          {glazeKeys.map((key) => {
                            const g = GLAZES[key];
                            if (!g) return null;
                            const isActive = key === activeKey;
                            return (
                              <button
                                key={key}
                                onClick={() => setSelectedGlazeKey(key)}
                                title={g.code ? `${g.code} ${g.name}` : g.name}
                                className="rounded-full cursor-pointer p-0 border-2 transition-shadow"
                                style={{
                                  width: 16,
                                  height: 16,
                                  background: g.hex || '#888',
                                  borderColor: isActive ? 'var(--ink)' : 'var(--border)',
                                  boxShadow: isActive ? '0 0 0 1.5px var(--paper)' : 'none',
                                }}
                              />
                            );
                          })}
                        </>
                      )}
                    </div>
                    {/* Glaze detail card */}
                    {!renderedMonochrome && activeGlaze && (
                      <div className="w-full max-w-[500px] border border-[var(--border)] rounded-sm p-2.5 bg-[var(--surface)]">
                        <div className="flex items-center gap-2 mb-1.5">
                          <div
                            className="w-2.5 h-2.5 rounded-full shrink-0 border border-[var(--border)]"
                            style={{ background: activeGlaze.hex || '#888' }}
                          />
                          <span className="text-sm font-[family-name:var(--font-fraunces)] font-semibold text-[var(--text)]">
                            {activeGlaze.name}
                          </span>
                          {activeGlaze.code && (
                            <span className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)] bg-[var(--border-light)] rounded px-1 py-0.5">
                              {activeGlaze.code}
                            </span>
                          )}
                          <span className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)] ml-auto">
                            {activeGlaze.surface}
                          </span>
                        </div>
                        <p className="text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] leading-snug mb-1">
                          {activeGlaze.color}
                        </p>
                        <div className="flex gap-2 flex-wrap text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
                          <span>{activeGlaze.brand}{activeGlaze.series ? ` ${activeGlaze.series}` : ''}</span>
                          <span>{'\u2206'}{activeGlaze.cone}</span>
                          {activeGlaze.foodSafe && (
                            <span className={activeGlaze.foodSafe === 'Yes' ? 'text-green-600' : 'text-[var(--text-muted)]'}>
                              {activeGlaze.foodSafe.toLowerCase().startsWith('yes') ? 'food safe' : activeGlaze.foodSafe}
                            </span>
                          )}
                        </div>
                        {activeGlaze.studioNotes && (
                          <p className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)] mt-1 leading-snug">
                            {activeGlaze.studioNotes}
                          </p>
                        )}
                        <div className="flex gap-1.5 mt-2">
                          {activeGlaze.brandUrl && (
                            <a
                              href={activeGlaze.brandUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--accent)] no-underline px-1.5 py-0.5 rounded border border-[var(--accent)]/20 bg-[var(--accent)]/5 hover:bg-[var(--accent)]/10 transition-colors"
                            >
                              brand page ↗
                            </a>
                          )}
                          {activeGlaze.glazySearch && (
                            <a
                              href={`https://glazy.org/search?search=${encodeURIComponent(activeGlaze.glazySearch)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-blue-600 no-underline px-1.5 py-0.5 rounded border border-blue-600/20 bg-blue-600/5 hover:bg-blue-600/10 transition-colors"
                            >
                              glazy feed ↗
                            </a>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
              {DETAIL_VIEWS.includes(activeView) && (
                <DetailView
                  assembly={assembly}
                  region={activeView === 'rim-detail' ? 'rim' : activeView === 'foot-detail' ? 'foot' : activeView === 'lid-detail' ? 'lid' : activeView === 'spout-detail' ? 'spout' : 'handle'}
                  rimTypeKey={design.rim.typeKey}
                  wallThickness={design.vessel.wallThicknessMm}
                  rimLipHeight={design.rim.lipHeightMm}
                  rimOverhang={design.rim.overHangMm}
                  rimFlare={design.rim.flareMm}
                  rimCustomPath={design.rim.customPath}
                  formatDim={fmt}
                  width={containerSize.width}
                  height={containerSize.height}
                />
              )}
              {activeView === 'rib' && assembly.profiles[0] && (
                needsRib ? (
                  <RibSilhouette
                    outerWall={assembly.profiles[0].outerWall}
                    innerWall={assembly.profiles[0].innerWall}
                    footHeight={assembly.footGeometry.outerPath[0]?.[1] ?? 0}
                    floorThickness={design.vessel.floorThicknessMm}
                    footOuterRadius={design.foot.diameterMm / 2}
                    rimDiameter={design.vessel.rimDiameterMm}
                    wallThickness={design.vessel.wallThicknessMm}
                    formName={design.meta.name}
                    showDims={showDims}
                    formatDim={fmt}
                    width={containerSize.width}
                    height={containerSize.height}
                  />
                ) : (
                  <div className="flex items-center justify-center h-full text-[var(--text-secondary)] text-sm font-[family-name:var(--font-ibm-plex-mono)]">
                    Wall under 1&quot; — too short for a rib tool
                  </div>
                )
              )}
              {activeView === 'plan' && (
                <PlanView
                  assembly={assembly}
                  design={design}
                  formatDim={fmt}
                  width={containerSize.width}
                  height={containerSize.height}
                />
              )}
              {activeView === 'surface' && (
                <SurfaceView
                  assembly={assembly}
                  design={design}
                  formatDim={fmt}
                  width={containerSize.width}
                  height={containerSize.height}
                />
              )}
              {activeView === 'comparative' && (
                <ComparativeView
                  assembly={assembly}
                  design={design}
                  profile={profile}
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
      <div className="hidden md:block sticky bottom-0 z-10 bg-[var(--surface)]">
        <ExportBar
          onSave={saveEntry}
          onExportSvg={exportComposedSvg}
          onExportPng={exportComposedPng}
          onExportRib={needsRib ? exportRibTool : undefined}
          onExportSTL={exportSTL}
          onPrint={exportPrint}
          isSaving={isSaving}
          hasUnsavedChanges={hasUnsavedChanges}
          isAuthenticated={isAuthenticated}
          saveError={saveError}
        />
      </div>

      {/* Mobile fixed bottom bar: export actions + drawer trigger */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-[var(--surface)] border-t border-[var(--border)] z-10" data-print-hide>
        <ExportBar
          onSave={saveEntry}
          onExportSvg={exportComposedSvg}
          onExportPng={exportComposedPng}
          onExportRib={needsRib ? exportRibTool : undefined}
          onExportSTL={exportSTL}
          onPrint={exportPrint}
          isSaving={isSaving}
          hasUnsavedChanges={hasUnsavedChanges}
          isAuthenticated={isAuthenticated}
          saveError={saveError}
        />
        <Drawer.Root>
          <Drawer.Trigger className="w-full flex items-center justify-center gap-2 py-3 border-t border-[var(--border)] bg-[var(--paper-warm)] cursor-pointer active:bg-[var(--border)]">
            <span className="text-sm font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] uppercase tracking-widest font-medium">
              Parameters
            </span>
            <svg width="12" height="7" viewBox="0 0 12 7" className="text-[var(--text-secondary)]">
              <path d="M1 6L6 1L11 6" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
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
    </InsightsContext.Provider>
  );
}
