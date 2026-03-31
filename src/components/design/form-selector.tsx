'use client';

import { useContext, useMemo, useState } from 'react';
import { PROFILES } from '@/lib/geometry/profiles';
import type { ProfileData } from '@/lib/geometry/profiles';
import { UnitFormatContext } from '@/components/ui/slider';
import type { ProfilePoint } from '@/lib/geometry/types';
import { computeVolumes } from '@/lib/geometry/volumes';

interface FormSelectorProps {
  currentProfileKey: string;
  onSelect: (profileKey: string) => void;
  className?: string;
}

function MiniProfile({ outer, size = 60 }: { outer: ProfilePoint[]; size?: number }) {
  if (outer.length < 2) return null;

  const maxR = Math.max(...outer.map(([r]) => r));
  const maxH = Math.max(...outer.map(([, h]) => h));
  const padding = 6;
  const drawW = size - padding * 2;
  const drawH = size - padding * 2;
  const scale = Math.min(drawW / (maxR * 2), drawH / maxH) * 0.9;

  const cx = size / 2;
  const baseY = size - padding;

  // Single continuous path: left wall (top→bottom) + base + right wall (bottom→top)
  const reversed = [...outer].reverse();
  const leftDown = reversed.map(([r, h]) => ({
    x: cx - r * scale,
    y: baseY - h * scale,
  }));
  const rightUp = outer.map(([r, h]) => ({
    x: cx + r * scale,
    y: baseY - h * scale,
  }));

  const allPoints = [...leftDown, ...rightUp];
  const d = allPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <path d={d} fill="none" stroke="var(--ink)" strokeWidth="1.5" />
    </svg>
  );
}

function profileVolumeMl(p: ProfileData): number {
  const result = computeVolumes({
    outer: p.outer.map((pt): ProfilePoint => [pt[0], pt[1]]),
    wallThickness: p.wallThickness,
    foot: {
      outerRadius: p.foot.outerRadius,
      innerRadius: p.foot.innerRadius,
      height: p.foot.height,
    },
    floor: { thickness: p.floor.thickness },
  });
  return result.interiorMl;
}

interface CategoryGroup {
  category: string;
  entries: { key: string; name: string; outer: ProfilePoint[]; volumeMl: number; brandReference?: string }[];
}

export function FormSelector({ currentProfileKey, onSelect, className = '' }: FormSelectorProps) {
  const fmt = useContext(UnitFormatContext);
  const isImperial = fmt(25.4).includes('in') || fmt(25.4).includes('"');
  const [search, setSearch] = useState('');
  const [openCategories, setOpenCategories] = useState<Set<string>>(() => {
    // Open the category that contains the current profile
    const current = PROFILES[currentProfileKey];
    const cat = current?.category ?? 'Drinking Vessels';
    return new Set([cat]);
  });

  const categories = useMemo(() => {
    const groups = new Map<string, CategoryGroup>();
    for (const [key, profile] of Object.entries(PROFILES)) {
      const cat = profile.category ?? 'Other';
      if (!groups.has(cat)) {
        groups.set(cat, { category: cat, entries: [] });
      }
      groups.get(cat)!.entries.push({
        key,
        name: profile.name,
        outer: profile.outer.map((p): ProfilePoint => [p[0], p[1]]),
        volumeMl: profileVolumeMl(profile),
        brandReference: profile.brandReference,
      });
    }
    return Array.from(groups.values());
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return categories;
    const q = search.toLowerCase();
    return categories
      .map((cat) => ({
        ...cat,
        entries: cat.entries.filter((e) => e.name.toLowerCase().includes(q)),
      }))
      .filter((cat) => cat.entries.length > 0);
  }, [categories, search]);

  function toggleCategory(cat: string) {
    setOpenCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) {
        next.delete(cat);
      } else {
        next.add(cat);
      }
      return next;
    });
  }

  // When searching, show all categories open
  const isSearching = search.trim().length > 0;

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <div className="relative">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search forms..."
          className="w-full px-2 py-1.5 pr-6 text-[13px] font-[family-name:var(--font-ibm-plex-mono)] bg-[var(--surface)] border border-[var(--border)] rounded-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] outline-none focus:border-[var(--accent)]"
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[13px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer leading-none"
            aria-label="Clear search"
          >
            &times;
          </button>
        )}
      </div>
      {filtered.map((cat) => {
        const isOpen = isSearching || openCategories.has(cat.category);
        return (
          <div key={cat.category}>
            <button
              onClick={() => toggleCategory(cat.category)}
              className="flex items-center justify-between w-full py-1 text-xs font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <span>{cat.category}</span>
              <span className="flex items-center gap-1">
                <span className="text-[11px] text-[var(--ink-faint)]">{cat.entries.length}</span>
                <span className="text-[11px]">{isOpen ? '\u25B4' : '\u25BE'}</span>
              </span>
            </button>
            {isOpen && (
              <div className="grid grid-cols-3 gap-2">
                {cat.entries.map((entry) => {
                  const isSelected = entry.key === currentProfileKey;
                  return (
                    <button
                      key={entry.key}
                      onClick={() => onSelect(entry.key)}
                      title={entry.brandReference ? `${entry.name}\nRef: ${entry.brandReference}` : entry.name}
                      className={`flex flex-col items-center gap-1 p-1.5 rounded-sm border cursor-pointer transition-colors ${
                        isSelected
                          ? 'border-[var(--accent)] bg-[var(--surface)]'
                          : 'border-[var(--border)] hover:border-[var(--ink-faint)]'
                      }`}
                    >
                      <MiniProfile outer={entry.outer} />
                      <span className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] truncate w-full text-center">
                        {entry.name}
                      </span>
                      {entry.volumeMl > 0 && (
                        <span className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--ink-faint)]">
                          {isImperial
                        ? `${(entry.volumeMl / 29.5735).toFixed(1)} oz`
                        : `${Math.round(entry.volumeMl)}ml`}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
