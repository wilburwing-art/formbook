'use client';

import { useMemo } from 'react';
import type { AssemblyResult } from '@/lib/geometry/types';
import { type ActiveView, VIEW_GROUPS, DETAIL_VIEWS } from '@/lib/views';

interface ViewSwitcherProps {
  activeView: ActiveView;
  setActiveView: (v: ActiveView) => void;
  assembly?: AssemblyResult;
  className?: string;
}

const BTN_BASE =
  'shrink-0 text-[13px] px-3 py-1.5 font-[family-name:var(--font-ibm-plex-mono)] transition-colors cursor-pointer';
const BTN_ACTIVE = 'bg-[var(--ink)] text-[var(--paper)]';
const BTN_INACTIVE = 'text-[var(--text-secondary)] hover:bg-[var(--border)]';
const DIVIDER = 'w-px self-stretch bg-[var(--border)]';

export function ViewSwitcher({ activeView, setActiveView, assembly, className }: ViewSwitcherProps) {
  const isDetailActive = DETAIL_VIEWS.includes(activeView);

  const detailViews = useMemo(() => {
    const detailGroup = VIEW_GROUPS.find((g) => g.category === 'detail');
    if (!detailGroup) return [];
    return detailGroup.views.filter((v) => {
      if (!v.conditional) return true;
      if (v.conditional === 'lid') return !!assembly?.lidGeometry;
      if (v.conditional === 'handle') return !!assembly?.handleGeometry;
      if (v.conditional === 'spout') return !!assembly?.spoutGeometry;
      return true;
    });
  }, [assembly?.lidGeometry, assembly?.handleGeometry, assembly?.spoutGeometry]);

  return (
    <div className={`flex flex-col items-center gap-1 ${className ?? ''}`}>
      {/* Primary row: grouped tabs with dividers */}
      <div className="inline-flex border border-[var(--border)] rounded-sm overflow-x-auto scrollbar-hide">
        {VIEW_GROUPS.map((group, gi) => {
          const isDetail = group.category === 'detail';
          return (
            <div key={group.label} className="contents">
              {gi > 0 && <span className={DIVIDER} />}
              {isDetail ? (
                /* Detail group: single parent button */
                <button
                  onClick={() => setActiveView(isDetailActive ? activeView : 'rim-detail')}
                  className={`${BTN_BASE} ${isDetailActive ? BTN_ACTIVE : BTN_INACTIVE}`}
                >
                  Detail
                </button>
              ) : (
                /* Non-detail groups: render each view button */
                group.views.map((v) => (
                  <button
                    key={v.value}
                    onClick={() => setActiveView(v.value)}
                    className={`${BTN_BASE} ${activeView === v.value ? BTN_ACTIVE : BTN_INACTIVE}`}
                  >
                    {v.label}
                  </button>
                ))
              )}
            </div>
          );
        })}
      </div>

      {/* Secondary row: detail subcategories (only when a detail view is active) */}
      {isDetailActive && detailViews.length > 0 && (
        <div className="inline-flex border border-[var(--border)] rounded-sm overflow-x-auto scrollbar-hide">
          {detailViews.map((v) => (
            <button
              key={v.value}
              onClick={() => setActiveView(v.value)}
              className={`${BTN_BASE} text-[12px] px-2 py-1 ${
                activeView === v.value ? BTN_ACTIVE : BTN_INACTIVE
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
