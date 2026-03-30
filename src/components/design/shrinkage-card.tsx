'use client';

import type { ClayBody } from '@/lib/geometry/types';
import { Card } from '@/components/ui/card';
import { Stat } from '@/components/ui/stat';

interface ShrinkageCardProps {
  clayBody: ClayBody;
  firedDiameterMm: number;
  className?: string;
}

export function ShrinkageCard({ clayBody, firedDiameterMm, className = '' }: ShrinkageCardProps) {
  const shrinkagePct = clayBody.shrinkage * 100;
  const throwingDiameter = firedDiameterMm / (1 - clayBody.shrinkage);
  const volumeShrinkage = (1 - Math.pow(1 - clayBody.shrinkage, 3)) * 100;

  return (
    <Card padding="sm" className={className}>
      <h4 className="text-xs font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-muted)] mb-2">
        Shrinkage
      </h4>
      <div className="grid grid-cols-2 gap-2">
        <Stat label="Linear" value={`${shrinkagePct.toFixed(1)}%`} />
        <Stat label="Volumetric" value={`${volumeShrinkage.toFixed(1)}%`} />
        <Stat label="Fired dia." value={`${firedDiameterMm.toFixed(1)}mm`} />
        <Stat label="Throwing dia." value={`${throwingDiameter.toFixed(1)}mm`} />
      </div>
    </Card>
  );
}
