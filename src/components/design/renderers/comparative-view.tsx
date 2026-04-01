'use client';

import { useMemo, useState, useCallback, useEffect } from 'react';
import type { AssemblyResult, ProfilePoint, PotteryDesign } from '@/lib/geometry/types';
import { composeAssembly } from '@/lib/geometry/assembly';
import { buildSilhouettePaths } from '@/lib/geometry/silhouette';
import { createClient } from '@/lib/supabase/client';
import { deserialize } from '@/lib/utils/design-serializer';

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface ComparativeViewProps {
  assembly: AssemblyResult;
  design: PotteryDesign;
  profile: ProfilePoint[];
  formatDim?: (mm: number) => string;
  width?: number;
  height?: number;
  className?: string;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const STROKE = {
  outline: { width: 2.0 },
  structural: { width: 1.0 },
  construction: { width: 0.4, dash: '4 4' },
  annotation: { width: 0.3 },
} as const;

const INK = 'var(--ink)';
const INK_LIGHT = 'var(--ink-light)';
const INK_FAINT = 'var(--ink-faint)';
const FONT_FAMILY = "'IBM Plex Mono', monospace";
const FONT_SIZE = 11;
const PADDING = 40;
const GAP = 20;

type CompareMode = 'variations' | 'library' | 'overlay';

interface Variation {
  label: string;
  outerWall: ProfilePoint[];
  heightMm: number;
  rimDiameterMm: number;
  isCurrent: boolean;
}

// ---------------------------------------------------------------------------
// Variation generators
// ---------------------------------------------------------------------------

function generateVariations(design: PotteryDesign, assembly: AssemblyResult): Variation[] {
  const primary = assembly.profiles[0];
  if (!primary) return [];

  const base = primary.outerWall;
  const baseH = design.vessel.heightMm;
  const baseRim = design.vessel.rimDiameterMm;

  const variations: Variation[] = [];

  // Current form (center)
  variations.push({
    label: 'current',
    outerWall: base,
    heightMm: baseH,
    rimDiameterMm: baseRim,
    isCurrent: true,
  });

  // Height variations
  for (const factor of [0.85, 1.15]) {
    const scaled = scaleProfile(base, 1, factor);
    variations.push({
      label: factor < 1 ? '-15% h' : '+15% h',
      outerWall: scaled,
      heightMm: baseH * factor,
      rimDiameterMm: baseRim,
      isCurrent: false,
    });
  }

  // Rim diameter variations
  for (const factor of [0.85, 1.15]) {
    const scaled = scaleProfile(base, factor, 1);
    variations.push({
      label: factor < 1 ? '-15% dia' : '+15% dia',
      outerWall: scaled,
      heightMm: baseH,
      rimDiameterMm: baseRim * factor,
      isCurrent: false,
    });
  }

  // Proportional scale
  for (const factor of [0.8, 1.2]) {
    const scaled = scaleProfile(base, factor, factor);
    variations.push({
      label: factor < 1 ? '80%' : '120%',
      outerWall: scaled,
      heightMm: baseH * factor,
      rimDiameterMm: baseRim * factor,
      isCurrent: false,
    });
  }

  return variations;
}

function scaleProfile(
  outerWall: ProfilePoint[],
  xFactor: number,
  yFactor: number,
): ProfilePoint[] {
  if (outerWall.length === 0) return [];
  const baseH = outerWall[0][1];
  return outerWall.map(([r, h]): ProfilePoint => [
    r * xFactor,
    baseH + (h - baseH) * yFactor,
  ]);
}

// ---------------------------------------------------------------------------
// Library entries
// ---------------------------------------------------------------------------

interface LibraryEntry {
  id: string;
  name: string;
  outerWall: ProfilePoint[];
  heightMm: number;
  rimDiameterMm: number;
}

function useLibraryEntries() {
  const [entries, setEntries] = useState<LibraryEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    if (loaded) return;
    setLoading(true);
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from('entries')
        .select('id, name, design')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false })
        .limit(20);

      if (!data) return;

      const parsed: LibraryEntry[] = [];
      for (const row of data) {
        try {
          const d = deserialize(typeof row.design === 'string' ? row.design : JSON.stringify(row.design));
          const asm = composeAssembly(d);
          const primary = asm.profiles[0];
          if (primary && primary.outerWall.length >= 2) {
            parsed.push({
              id: row.id,
              name: row.name || 'Untitled',
              outerWall: primary.outerWall,
              heightMm: d.vessel.heightMm,
              rimDiameterMm: d.vessel.rimDiameterMm,
            });
          }
        } catch {
          // skip malformed entries
        }
      }
      setEntries(parsed);
      setLoaded(true);
    } finally {
      setLoading(false);
    }
  }, [loaded]);

  return { entries, loading, load, loaded };
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function ComparativeView({
  assembly,
  design,
  profile,
  formatDim,
  width = 600,
  height = 600,
  className,
}: ComparativeViewProps) {
  const fmt = formatDim ?? ((mm: number) => `${mm.toFixed(1)}mm`);
  const [mode, setMode] = useState<CompareMode>('variations');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const library = useLibraryEntries();

  // Load library entries when switching to library or overlay mode
  useEffect(() => {
    if (mode === 'library' || mode === 'overlay') {
      library.load();
    }
  }, [mode, library.load]);

  const variations = useMemo(
    () => generateVariations(design, assembly),
    [design, assembly],
  );

  // Build the items to render based on mode
  const items: Variation[] = useMemo(() => {
    if (mode === 'variations') return variations;

    // Library or overlay mode: current + selected entries
    const current: Variation = {
      label: design.meta.name || 'current',
      outerWall: assembly.profiles[0]?.outerWall ?? [],
      heightMm: design.vessel.heightMm,
      rimDiameterMm: design.vessel.rimDiameterMm,
      isCurrent: true,
    };

    const selected = library.entries
      .filter((e) => selectedIds.has(e.id))
      .map((e): Variation => ({
        label: e.name,
        outerWall: e.outerWall,
        heightMm: e.heightMm,
        rimDiameterMm: e.rimDiameterMm,
        isCurrent: false,
      }));

    return [current, ...selected];
  }, [mode, variations, library.entries, selectedIds, design, assembly]);

  const rendering = useMemo(() => {
    if (items.length === 0) return null;

    const n = items.length;
    const drawW = width - PADDING * 2;
    const drawH = height - PADDING * 2 - 60;

    // Find global max height and max radius for uniform scaling
    let globalMaxH = 0;
    let globalMaxR = 0;
    for (const item of items) {
      if (item.outerWall.length < 2) continue;
      const minH = item.outerWall[0][1];
      const maxH = item.outerWall[item.outerWall.length - 1][1];
      globalMaxH = Math.max(globalMaxH, maxH - minH);
      globalMaxR = Math.max(globalMaxR, ...item.outerWall.map(([r]) => r));
    }

    if (globalMaxH <= 0 || globalMaxR <= 0) return null;

    const elements: React.ReactElement[] = [];
    const baselineY = PADDING + drawH;

    if (mode === 'overlay') {
      // Overlay mode: all profiles on same axes, centered
      const centerX = width / 2;
      const scaleX = drawW / (globalMaxR * 2.2);
      const scaleY = drawH / (globalMaxH * 1.1);
      const scale = Math.min(scaleX, scaleY);

      // Baseline
      elements.push(
        <line key="baseline"
          x1={PADDING} y1={baselineY}
          x2={width - PADDING} y2={baselineY}
          stroke={INK_FAINT} strokeWidth={STROKE.construction.width} strokeDasharray={STROKE.construction.dash} />,
      );

      // Centerline
      elements.push(
        <line key="cl" x1={centerX} y1={baselineY} x2={centerX} y2={PADDING}
          stroke={INK_FAINT} strokeWidth={STROKE.construction.width} strokeDasharray={STROKE.construction.dash} />,
      );

      // Render non-current items first (behind), then current on top
      const sorted = [...items].sort((a, b) => (a.isCurrent ? 1 : 0) - (b.isCurrent ? 1 : 0));

      sorted.forEach((item, i) => {
        if (item.outerWall.length < 2) return;
        const baseH = item.outerWall[0][1];
        const tx = (r: number) => centerX + r * scale;
        const ty = (h: number) => baselineY - (h - baseH) * scale;
        const sil = buildSilhouettePaths(item.outerWall, tx, ty);

        const strokeW = item.isCurrent ? STROKE.outline.width : STROKE.construction.width;
        const color = item.isCurrent ? INK : INK_LIGHT;
        const opacity = item.isCurrent ? 1 : 0.35;

        elements.push(
          <path key={`r-${i}`} d={sil.rightPath} fill="none" stroke={color} strokeWidth={strokeW} opacity={opacity} />,
          <path key={`l-${i}`} d={sil.leftPath} fill="none" stroke={color} strokeWidth={strokeW} opacity={opacity} />,
          <line key={`b-${i}`} {...sil.baseLine} stroke={color} strokeWidth={strokeW} opacity={opacity} />,
        );
      });

      // Labels listed below
      let labelY = baselineY + 14;
      for (const item of items) {
        const weight = item.isCurrent ? 600 : 400;
        const color = item.isCurrent ? INK : INK_LIGHT;
        elements.push(
          <text key={`lbl-${item.label}`} x={centerX} y={labelY}
            fill={color} fontSize={FONT_SIZE} fontFamily={FONT_FAMILY}
            textAnchor="middle" fontWeight={weight}>
            {item.label} ({fmt(item.rimDiameterMm)} x {fmt(item.heightMm)})
          </text>,
        );
        labelY += 14;
      }
    } else {
      // Side-by-side mode (variations or library)
      const slotW = (drawW - GAP * (n - 1)) / n;
      const scaleX = slotW / (globalMaxR * 2.2);
      const scaleY = drawH / (globalMaxH * 1.1);
      const scale = Math.min(scaleX, scaleY);

      elements.push(
        <line key="baseline"
          x1={PADDING} y1={baselineY}
          x2={width - PADDING} y2={baselineY}
          stroke={INK_FAINT} strokeWidth={STROKE.construction.width} strokeDasharray={STROKE.construction.dash} />,
      );

      items.forEach((item, i) => {
        if (item.outerWall.length < 2) return;

        const slotX = PADDING + i * (slotW + GAP) + slotW / 2;
        const baseH = item.outerWall[0][1];

        const tx = (r: number) => slotX + r * scale;
        const ty = (h: number) => baselineY - (h - baseH) * scale;

        const sil = buildSilhouettePaths(item.outerWall, tx, ty);

        const strokeW = item.isCurrent ? STROKE.outline.width : STROKE.structural.width;
        const color = item.isCurrent ? INK : INK_LIGHT;

        elements.push(
          <path key={`r-${i}`} d={sil.rightPath} fill="none" stroke={color} strokeWidth={strokeW} />,
          <path key={`l-${i}`} d={sil.leftPath} fill="none" stroke={color} strokeWidth={strokeW} />,
          <line key={`b-${i}`} {...sil.baseLine} stroke={color} strokeWidth={strokeW} />,
        );

        // Centerline
        const topY = ty(item.outerWall[item.outerWall.length - 1][1]);
        elements.push(
          <line key={`cl-${i}`} x1={slotX} y1={baselineY} x2={slotX} y2={topY}
            stroke={INK_FAINT} strokeWidth={STROKE.construction.width} strokeDasharray={STROKE.construction.dash} />,
        );

        // Label
        elements.push(
          <text key={`lbl-${i}`} x={slotX} y={baselineY + 16}
            fill={item.isCurrent ? INK : INK_LIGHT} fontSize={FONT_SIZE} fontFamily={FONT_FAMILY}
            textAnchor="middle" fontWeight={item.isCurrent ? 600 : 400}>
            {item.label}
          </text>,
        );

        // Dimensions
        elements.push(
          <text key={`dim-${i}`} x={slotX} y={baselineY + 28}
            fill={INK_LIGHT} fontSize={9} fontFamily={FONT_FAMILY} textAnchor="middle">
            {fmt(item.rimDiameterMm)} x {fmt(item.heightMm)}
          </text>,
        );
      });
    }

    // View label
    elements.push(
      <text key="label" x={width / 2} y={20} textAnchor="middle"
        fill={INK_LIGHT} fontSize={10} fontFamily={FONT_FAMILY} fontWeight={400} letterSpacing="0.05em">
        COMPARATIVE VIEW
      </text>,
    );

    return elements;
  }, [items, width, height, fmt, mode]);

  const toggleEntry = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="flex flex-col items-center gap-2" style={{ maxWidth: width }}>
      {/* Mode switcher */}
      <div className="inline-flex border border-[var(--border)] rounded-sm overflow-hidden" data-print-hide>
        <button
          onClick={() => setMode('variations')}
          className={`text-[12px] px-3 py-1 font-[family-name:var(--font-ibm-plex-mono)] transition-colors cursor-pointer ${
            mode === 'variations' ? 'bg-[var(--ink)] text-[var(--paper)]' : 'text-[var(--text-secondary)] hover:bg-[var(--border)]'
          }`}
        >
          Variations
        </button>
        <button
          onClick={() => setMode('library')}
          className={`text-[12px] px-3 py-1 font-[family-name:var(--font-ibm-plex-mono)] transition-colors cursor-pointer ${
            mode === 'library' ? 'bg-[var(--ink)] text-[var(--paper)]' : 'text-[var(--text-secondary)] hover:bg-[var(--border)]'
          }`}
        >
          Library
        </button>
        <button
          onClick={() => setMode('overlay')}
          className={`text-[12px] px-3 py-1 font-[family-name:var(--font-ibm-plex-mono)] transition-colors cursor-pointer ${
            mode === 'overlay' ? 'bg-[var(--ink)] text-[var(--paper)]' : 'text-[var(--text-secondary)] hover:bg-[var(--border)]'
          }`}
        >
          Overlay
        </button>
      </div>

      {/* Library entry picker */}
      {(mode === 'library' || mode === 'overlay') && (
        <div className="flex flex-wrap gap-1.5 justify-center max-w-full px-2" data-print-hide>
          {library.loading && (
            <span className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
              Loading entries...
            </span>
          )}
          {library.loaded && library.entries.length === 0 && (
            <span className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
              No saved entries found
            </span>
          )}
          {library.entries.map((entry) => (
            <button
              key={entry.id}
              onClick={() => toggleEntry(entry.id)}
              className={`text-[11px] px-2 py-0.5 font-[family-name:var(--font-ibm-plex-mono)] border rounded-sm transition-colors cursor-pointer ${
                selectedIds.has(entry.id)
                  ? 'bg-[var(--ink)] text-[var(--paper)] border-[var(--ink)]'
                  : 'text-[var(--text-secondary)] border-[var(--border)] hover:bg-[var(--border)]'
              }`}
            >
              {entry.name}
            </button>
          ))}
        </div>
      )}

      {/* SVG viewport */}
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className={className}
        style={{ fontFamily: FONT_FAMILY }}
      >
        {rendering}
      </svg>
    </div>
  );
}
