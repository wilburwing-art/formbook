'use client';

import type { VolumeResult } from '@/lib/geometry/types';
import { Stat } from '@/components/ui/stat';

interface StatsBarProps {
  volumes: VolumeResult;
  validationWarning?: string;
  className?: string;
}

export function StatsBar({ volumes, validationWarning, className = '' }: StatsBarProps) {
  return (
    <div className={`flex flex-wrap gap-4 px-3 py-2 border-b border-[var(--border)] ${className}`} data-print-hide>
      <Stat label="Interior" value={`${volumes.interiorMl.toFixed(0)} ml`} />
      <Stat label="Fired" value={`${volumes.firedInteriorMl.toFixed(0)} ml`} />
      <Stat label="Clay" value={`${volumes.clayWeightG.toFixed(0)} g`} />
      <Stat label="Glaze" value={`${volumes.glazeAreaCm2.toFixed(0)} cm²`} />
      {validationWarning && (
        <Stat label="Warning" value={validationWarning} warning />
      )}
    </div>
  );
}
