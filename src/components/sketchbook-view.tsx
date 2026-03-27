'use client';

import { useMemo, useRef, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { packRects, type PackRect } from '@/lib/utils/bin-pack';
import { STAGE_COLORS, type LifecycleStage } from '@/lib/geometry/types';

export interface SketchbookEntry {
  id: string;
  name: string;
  composed_svg: string | null;
  lifecycle_stage?: string;
  updated_at: string;
  clay_name?: string;
}

interface SketchbookViewProps {
  entries: SketchbookEntry[];
  className?: string;
}

/** Scale factor based on lifecycle stage — finished pieces render larger */
function stageScale(stage?: string): number {
  switch (stage) {
    case 'finished': return 1.2;
    case 'glaze-firing':
    case 'glazing': return 1.1;
    case 'bisque':
    case 'bisque-firing': return 1.0;
    case 'bone-dry':
    case 'greenware': return 0.9;
    case 'trimming':
    case 'throwing': return 0.85;
    case 'reclaim':
    case 'seconds': return 0.75;
    default: return 1.0;
  }
}

/** Opacity based on lifecycle stage — early stages are lighter */
function stageOpacity(stage?: string): number {
  switch (stage) {
    case 'finished': return 1.0;
    case 'glaze-firing':
    case 'glazing':
    case 'bisque':
    case 'bisque-firing': return 0.9;
    case 'bone-dry':
    case 'greenware': return 0.7;
    case 'trimming':
    case 'throwing': return 0.55;
    case 'reclaim':
    case 'seconds': return 0.4;
    default: return 0.85;
  }
}

/** Crop SVG to just the isometric plate (top-left plate of the composed page) */
function cropToIsometric(svg: string): string {
  // The composed page SVG has viewBox="0 0 595 842"
  // The isometric plate is at roughly x=32, y=66, w=308, h=370
  // Replace the viewBox to crop to just that region
  return svg
    .replace(/viewBox="[^"]*"/, 'viewBox="20 50 340 400"')
    .replace(/width="[^"]*"/, '')
    .replace(/height="[^"]*"/, '');
}

export function SketchbookView({ entries, className }: SketchbookViewProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(800);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  // Measure container width
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerWidth(entry.contentRect.width);
      }
    });
    observer.observe(el);
    setContainerWidth(el.clientWidth);
    return () => observer.disconnect();
  }, []);

  // Base thumbnail size scales with container
  const baseSize = Math.max(100, Math.min(180, containerWidth / 5));

  // Build pack rects with variable sizes
  const packInput: (PackRect & { entry: SketchbookEntry })[] = useMemo(() => {
    return entries.map((entry) => {
      const scale = stageScale(entry.lifecycle_stage);
      const w = Math.round(baseSize * scale * 0.85); // 3:4 aspect, width
      const h = Math.round(baseSize * scale);
      return { id: entry.id, w, h, entry };
    });
  }, [entries, baseSize]);

  const { packed, totalHeight } = useMemo(() => {
    return packRects(
      packInput.map(({ id, w, h }) => ({ id, w, h })),
      containerWidth,
      6,
    );
  }, [packInput, containerWidth]);

  // Map packed positions to entries
  const entryMap = useMemo(() => {
    const map = new Map<string, SketchbookEntry>();
    for (const item of packInput) {
      map.set(item.id, item.entry);
    }
    return map;
  }, [packInput]);

  if (entries.length === 0) {
    return (
      <div className={`flex items-center justify-center py-20 ${className ?? ''}`}>
        <p className="text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
          No entries yet.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden ${className ?? ''}`}
      style={{ height: totalHeight || 'auto', minHeight: 200 }}
    >
      {packed.map((rect) => {
        const entry = entryMap.get(rect.id);
        if (!entry) return null;

        const isHovered = hoveredId === rect.id;
        const opacity = stageOpacity(entry.lifecycle_stage);
        const stageColor = entry.lifecycle_stage
          ? STAGE_COLORS[entry.lifecycle_stage as LifecycleStage]
          : undefined;

        return (
          <button
            key={rect.id}
            onClick={() => router.push(`/entry/${rect.id}`)}
            onMouseEnter={() => setHoveredId(rect.id)}
            onMouseLeave={() => setHoveredId(null)}
            className="absolute cursor-pointer border border-transparent transition-all duration-200 ease-out rounded-sm overflow-hidden"
            style={{
              left: rect.x,
              top: rect.y,
              width: rect.w,
              height: rect.h,
              transform: `rotate(${rect.rotation}deg)${isHovered ? ' scale(1.05) translateY(-4px)' : ''}`,
              transformOrigin: 'center center',
              zIndex: isHovered ? 20 : 1,
              opacity: isHovered ? 1 : opacity,
              boxShadow: isHovered ? '0 8px 24px rgba(0,0,0,0.15)' : 'none',
              borderColor: isHovered ? 'var(--accent)' : 'transparent',
            }}
          >
            {/* SVG thumbnail */}
            <div className="w-full h-full bg-[var(--paper-warm)]">
              {entry.composed_svg ? (
                <div
                  className="w-full h-full [&_svg]:w-full [&_svg]:h-full"
                  dangerouslySetInnerHTML={{ __html: cropToIsometric(entry.composed_svg) }}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <span className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--ink-faint)]">
                    {entry.name}
                  </span>
                </div>
              )}
            </div>

            {/* Annotation fragment — name + stage */}
            <div
              className="absolute bottom-0 left-0 right-0 px-1 py-0.5 bg-gradient-to-t from-[var(--paper)] to-transparent"
              style={{ transform: `rotate(${-rect.rotation * 0.3}deg)` }}
            >
              <span className="text-[7px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--ink-light)] truncate block">
                {entry.name}
              </span>
              {entry.clay_name && (
                <span className="text-[6px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--ink-faint)] truncate block">
                  {entry.clay_name}
                </span>
              )}
            </div>

            {/* Stage dot */}
            {stageColor && (
              <div
                className="absolute top-1 right-1 w-2 h-2 rounded-full"
                style={{ backgroundColor: stageColor }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
