'use client';

import { useContext, useState } from 'react';
import type { PotteryDesign, VolumeResult } from '@/lib/geometry/types';
import { Stat } from '@/components/ui/stat';
import { UnitFormatContext } from '@/components/ui/slider';

const ML_PER_FLOZ = 29.5735;
const G_PER_OZ = 28.3495;
const CM2_PER_IN2 = 6.4516;
const G_PER_LB = 453.592;

interface StatsBarProps {
  volumes: VolumeResult;
  validationWarning?: string;
  design?: PotteryDesign;
  className?: string;
}

export function StatsBar({ volumes, validationWarning, design, className = '' }: StatsBarProps) {
  const fmt = useContext(UnitFormatContext);
  const imperial = fmt(25.4).includes('in');
  const [batchCount, setBatchCount] = useState(1);
  const [batchOpen, setBatchOpen] = useState(false);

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

  // Batch / throw sheet calculations
  const shrinkage = design?.clayBody.shrinkage ?? 0;
  const gs = shrinkage > 0 ? 1 / (1 - shrinkage) : 1;
  const throwH = design ? design.vessel.heightMm * gs : 0;
  const throwRim = design ? design.vessel.rimDiameterMm * gs : 0;
  const throwBase = design ? design.vessel.baseDiameterMm * gs : 0;
  const totalClayG = volumes.clayWeightG * batchCount;
  const totalGlazeArea = volumes.glazeAreaCm2 * batchCount;

  return (
    <div className={`border-b border-[var(--border)] ${className}`} data-print-hide>
      <div className="flex flex-wrap gap-4 px-3 py-2 items-center">
        <Stat label="Interior" value={vol} />
        <Stat label="Fired" value={fired} />
        <Stat label="Clay" value={clay} />
        <Stat label="Glaze" value={glaze} />
        {validationWarning && (
          <Stat label="Warning" value={validationWarning} warning />
        )}
        {design && (
          <button
            onClick={() => setBatchOpen((o) => !o)}
            className={`ml-auto text-[11px] font-[family-name:var(--font-ibm-plex-mono)] px-2 py-1 rounded-sm border cursor-pointer transition-colors ${
              batchOpen
                ? 'bg-[var(--ink)] text-[var(--paper)] border-[var(--ink)]'
                : 'text-[var(--text-muted)] border-[var(--border)] hover:border-[var(--ink)]'
            }`}
          >
            Batch
          </button>
        )}
      </div>

      {batchOpen && design && (
        <div className="px-3 py-2 border-t border-[var(--border)] bg-[var(--surface)]">
          <div className="flex flex-wrap gap-4 items-end">
            <div className="flex flex-col gap-0.5">
              <span className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)] uppercase tracking-wide">
                Pieces
              </span>
              <input
                type="number"
                min={1}
                max={999}
                value={batchCount}
                onChange={(e) => setBatchCount(Math.max(1, Math.min(999, parseInt(e.target.value) || 1)))}
                className="w-16 px-1.5 py-0.5 text-sm font-[family-name:var(--font-ibm-plex-mono)] bg-[var(--paper)] border border-[var(--border)] rounded-sm text-[var(--text)] outline-none"
              />
            </div>

            {shrinkage > 0 && (
              <>
                <Stat label="Throw height" value={fmt(throwH)} />
                <Stat label="Throw rim" value={fmt(throwRim)} />
                <Stat label="Throw base" value={fmt(throwBase)} />
              </>
            )}

            <Stat
              label="Total clay"
              value={imperial
                ? `${(totalClayG / G_PER_LB).toFixed(1)} lb`
                : `${totalClayG >= 1000
                    ? `${(totalClayG / 1000).toFixed(1)} kg`
                    : `${totalClayG.toFixed(0)} g`}`}
            />
            <Stat
              label="Total glaze area"
              value={imperial
                ? `${(totalGlazeArea / CM2_PER_IN2).toFixed(0)} in²`
                : `${totalGlazeArea.toFixed(0)} cm²`}
            />
          </div>
        </div>
      )}
    </div>
  );
}
