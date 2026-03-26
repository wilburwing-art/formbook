'use client';

import { useMemo } from 'react';
import { ToggleGroup } from '@/components/ui/toggle-group';
import type { AssemblyResult } from '@/lib/geometry/types';

type ActiveView = 'composed' | 'isometric' | 'elevation' | 'cross-section' | 'rendered' | 'rim-detail' | 'foot-detail' | 'lid-detail' | 'handle-detail';

interface ViewSwitcherProps {
  activeView: ActiveView;
  setActiveView: (v: ActiveView) => void;
  assembly?: AssemblyResult;
  className?: string;
}

const BASE_OPTIONS: { value: ActiveView; label: string }[] = [
  { value: 'composed', label: 'Composed' },
  { value: 'isometric', label: 'Isometric' },
  { value: 'elevation', label: 'Elevation' },
  { value: 'cross-section', label: 'Section' },
  { value: 'rendered', label: 'Rendered' },
];

export function ViewSwitcher({ activeView, setActiveView, assembly, className }: ViewSwitcherProps) {
  const options = useMemo(() => {
    const opts = [...BASE_OPTIONS];
    // Detail tabs — only visible when the component exists
    opts.push({ value: 'rim-detail', label: 'Rim' });
    opts.push({ value: 'foot-detail', label: 'Foot' });
    if (assembly?.lidGeometry) {
      opts.push({ value: 'lid-detail', label: 'Lid' });
    }
    if (assembly?.handleGeometry) {
      opts.push({ value: 'handle-detail', label: 'Handle' });
    }
    return opts;
  }, [assembly?.lidGeometry, assembly?.handleGeometry]);

  return (
    <ToggleGroup
      options={options}
      value={activeView}
      onChange={setActiveView}
      className={className}
    />
  );
}
