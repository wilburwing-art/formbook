'use client';

import { useMemo } from 'react';
import { Drawer } from 'vaul';
import { useDesign } from '@/hooks/use-design';
import type { ProfilePoint, PotteryDesign } from '@/lib/geometry/types';
import { PROFILES, validateCustomPoints } from '@/lib/geometry/profiles';
import { ViewSwitcher } from './view-switcher';
import { StatsBar } from './stats-bar';
import { ExportBar } from './export-bar';
import { ParameterPanel } from './parameter-panel';
import { ComposedPage } from './renderers/composed-page';
import { CrossSection } from './renderers/cross-section';
import { IsometricView } from './renderers/isometric-view';

interface DesignWorkspaceProps {
  initialDesign?: PotteryDesign;
}

export function DesignWorkspace({ initialDesign }: DesignWorkspaceProps) {
  const {
    design,
    dispatch,
    assembly,
    volumes,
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

  const profile = useMemo((): ProfilePoint[] => {
    if (design.vessel.profileKey === 'custom' && design.vessel.customPoints) {
      return design.vessel.customPoints.map((p): ProfilePoint => [p.x, p.y]);
    }
    const data = PROFILES[design.vessel.profileKey];
    if (!data) return [];
    return data.outer.map((p): ProfilePoint => [p[0], p[1]]);
  }, [design.vessel.profileKey, design.vessel.customPoints]);

  const validationWarning = useMemo((): string | undefined => {
    if (design.vessel.profileKey !== 'custom' || !design.vessel.customPoints) return undefined;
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
          {/* View switcher */}
          <div className="flex items-center justify-center py-2 border-b border-[var(--border)]" data-print-hide>
            <ViewSwitcher activeView={activeView} setActiveView={setActiveView} />
          </div>

          {/* Canvas area */}
          <div className="flex-1 overflow-auto flex items-start justify-center p-4 bg-[var(--paper-warm)]">
            {activeView === 'composed' && (
              <ComposedPage
                assembly={assembly}
                design={design}
                volumes={volumes}
                profile={profile}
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
                showDims
                width={500}
                height={600}
              />
            )}
            {activeView === 'isometric' && (
              <IsometricView
                assembly={assembly}
                profile={profile}
                wallThickness={design.vessel.wallThicknessMm}
                showLid={!!design.lid}
                perforations={design.vessel.perforations}
                width={500}
                height={500}
              />
            )}
          </div>
        </div>
      </div>

      {/* Export bar */}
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

      {/* Mobile bottom sheet via Vaul */}
      <div className="md:hidden" data-print-hide>
        <Drawer.Root>
          <Drawer.Trigger className="fixed bottom-0 left-0 right-0 h-[64px] bg-[var(--surface)] border-t border-[var(--border)] flex items-center justify-center z-10">
            <div className="w-10 h-1 rounded-full bg-[var(--ink-faint)]" />
          </Drawer.Trigger>
          <Drawer.Portal>
            <Drawer.Overlay className="fixed inset-0 bg-black/40 z-20" />
            <Drawer.Content className="fixed bottom-0 left-0 right-0 bg-[var(--surface)] border-t border-[var(--border)] rounded-t-lg z-30" style={{ maxHeight: '70vh' }}>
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
  );
}
