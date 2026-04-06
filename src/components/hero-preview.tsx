'use client';

import { useMemo } from 'react';
import { createDefaultDesign } from '@/lib/geometry/assembly';
import { composeAssembly } from '@/lib/geometry/assembly';
import { computeVolumes } from '@/lib/geometry/volumes';
import { ComposedPage } from '@/components/design/renderers/composed-page';

export function HeroPreview() {
  const design = useMemo(() => createDefaultDesign(), []);
  const assembly = useMemo(() => composeAssembly(design), [design]);

  const volumes = useMemo(() => {
    if (assembly.profiles.length === 0) {
      return { interiorMl: 0, firedInteriorMl: 0, wallCm3: 0, clayWeightG: 0, glazeAreaCm2: 0, cgHeightMm: 0 };
    }
    const scaledOuter = assembly.profiles[0].outerWall;
    const result = computeVolumes(
      {
        outer: scaledOuter,
        wallThickness: design.vessel.wallThicknessMm,
        foot: {
          outerRadius: design.foot.diameterMm / 2,
          innerRadius: design.foot.innerDiameterMm / 2,
          height: design.foot.heightMm,
        },
        floor: { thickness: design.vessel.floorThicknessMm },
      },
      1,
      design.clayBody.shrinkage,
      design.clayBody.density,
    );
    return {
      interiorMl: result.interiorMl,
      firedInteriorMl: result.firedInteriorMl,
      wallCm3: result.wallCm3,
      clayWeightG: result.clayWeightG,
      glazeAreaCm2: result.glazeAreaCm2,
      cgHeightMm: result.cgHeightMm,
    };
  }, [design, assembly]);

  const profile = assembly.profiles[0]?.outerWall ?? [];

  return (
    <div className="w-full max-w-md mx-auto opacity-80 pointer-events-none">
      <ComposedPage
        assembly={assembly}
        design={design}
        volumes={volumes}
        profile={profile}
      />
    </div>
  );
}
