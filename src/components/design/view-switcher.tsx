'use client';

import { ToggleGroup } from '@/components/ui/toggle-group';

type ActiveView = 'composed' | 'isometric' | 'cross-section';

interface ViewSwitcherProps {
  activeView: ActiveView;
  setActiveView: (v: ActiveView) => void;
  className?: string;
}

const VIEW_OPTIONS: { value: ActiveView; label: string }[] = [
  { value: 'composed', label: 'Composed' },
  { value: 'isometric', label: 'Isometric' },
  { value: 'cross-section', label: 'Section' },
];

export function ViewSwitcher({ activeView, setActiveView, className }: ViewSwitcherProps) {
  return (
    <ToggleGroup
      options={VIEW_OPTIONS}
      value={activeView}
      onChange={setActiveView}
      className={className}
    />
  );
}
