'use client';

import { useContext } from 'react';
import type { VolumeResult } from '@/lib/geometry/types';
import { Stat } from '@/components/ui/stat';
import { UnitFormatContext } from '@/components/ui/slider';

const ML_PER_FLOZ = 29.5735;
const G_PER_OZ = 28.3495;
const CM2_PER_IN2 = 6.4516;

interface StatsBarProps {
  volumes: VolumeResult;
  validationWarning?: string;
  className?: string;
}

export function StatsBar({ volumes, validationWarning, className = '' }: StatsBarProps) {
  const fmt = useContext(UnitFormatContext);
  // Detect imperial by checking if fmt(25.4) contains "in"
  const imperial = fmt(25.4).includes('in');

  const vol = imperial
    ? `${(volumes.interiorMl / ML_PER_FLOZ).toFixed(1)} fl oz`
    : `${volumes.interiorMl.toFixed(0)} ml`;
  const fired = imperial
    ? `${(volumes.firedInteriorMl / ML_PER_FLOZ).toFixed(1)} fl oz`
    : `${volumes.firedInteriorMl.toFixed(0)} ml`;
  const clay = imperial
    ? `${(volumes.clayWeightG / G_PER_OZ).toFixed(1)} oz`
    : `${volumes.clayWeightG.toFixed(0)} g`;
  const glaze = imperial
    ? `${(volumes.glazeAreaCm2 / CM2_PER_IN2).toFixed(0)} in²`
    : `${volumes.glazeAreaCm2.toFixed(0)} cm²`;

  return (
    <div className={`flex flex-wrap gap-4 px-3 py-2 border-b border-[var(--border)] ${className}`} data-print-hide>
      <Stat label="Interior" value={vol} />
      <Stat label="Fired" value={fired} />
      <Stat label="Clay" value={clay} />
      <Stat label="Glaze" value={glaze} />
      {validationWarning && (
        <Stat label="Warning" value={validationWarning} warning />
      )}
    </div>
  );
}
