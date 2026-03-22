'use client';

import { useMemo } from 'react';
import { PROFILES } from '@/lib/geometry/profiles';
import type { ProfilePoint } from '@/lib/geometry/types';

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

  const rightPath = outer
    .map(([r, h], i) => {
      const x = cx + r * scale;
      const y = baseY - h * scale;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  const leftPath = outer
    .map(([r, h], i) => {
      const x = cx - r * scale;
      const y = baseY - h * scale;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <path d={rightPath} fill="none" stroke="var(--ink)" strokeWidth="1.5" />
      <path d={leftPath} fill="none" stroke="var(--ink)" strokeWidth="1.5" />
    </svg>
  );
}

export function FormSelector({ currentProfileKey, onSelect, className = '' }: FormSelectorProps) {
  const profileKeys = useMemo(() => Object.keys(PROFILES), []);

  return (
    <div className={`grid grid-cols-3 gap-2 ${className}`}>
      {profileKeys.map((key) => {
        const profile = PROFILES[key];
        const outer = profile.outer.map((p): ProfilePoint => [p[0], p[1]]);
        const isSelected = key === currentProfileKey;

        return (
          <button
            key={key}
            onClick={() => onSelect(key)}
            className={`flex flex-col items-center gap-1 p-1.5 rounded-sm border cursor-pointer transition-colors ${
              isSelected
                ? 'border-[var(--accent)] bg-[var(--surface)]'
                : 'border-[var(--border)] hover:border-[var(--ink-faint)]'
            }`}
          >
            <MiniProfile outer={outer} />
            <span className="text-[8px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] truncate w-full text-center">
              {profile.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}
