'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { PROFILES } from '@/lib/geometry/profiles';
import { CLAY_BODIES } from '@/lib/geometry/clay-bodies';
import { composeAssembly } from '@/lib/geometry/assembly';
import { CrossSection } from '@/components/design/renderers/cross-section';
import { RibSilhouette } from '@/components/design/renderers/rib-silhouette';
import type { PotteryDesign, AssemblyResult } from '@/lib/geometry/types';
import type { ProfileData } from '@/lib/geometry/profiles';

const PROFILE_KEYS = Object.keys(PROFILES).filter((k) => k !== 'custom');

function buildDesignFromProfile(key: string, profile: ProfileData): PotteryDesign {
  const now = new Date().toISOString();
  const clay = CLAY_BODIES['stoneware'];

  return {
    schemaVersion: 4,
    meta: { name: profile.name, createdAt: now, updatedAt: now },
    vessel: {
      profileKey: key,
      customPoints: profile.outer.map((p) => ({ x: p[0], y: p[1] })),
      heightMm: profile.outer[profile.outer.length - 1][1],
      rimDiameterMm: profile.rimDiameter,
      baseDiameterMm: profile.foot.outerRadius * 2,
      wallThicknessMm: profile.wallThickness,
      floorThicknessMm: profile.floor.thickness,
      interiorDepthMm: profile.interiorDepth,
    },
    foot: {
      style: 'trimmed',
      heightMm: profile.foot.height,
      diameterMm: profile.foot.outerRadius * 2,
      innerDiameterMm: profile.foot.innerRadius * 2,
    },
    rim: {
      typeKey: 'rounded',
      flareMm: 0,
      lipHeightMm: profile.rimLip.height,
      overHangMm: profile.rimLip.overhang,
    },
    clayBody: {
      key: 'stoneware',
      name: clay.name,
      shrinkage: clay.shrinkage / 100,
      density: clay.density,
      firingTempC: 1220,
      description: clay.desc,
    },
    glazes: [],
    firingNotes: '',
    lifecycleStage: 'throwing',
    lifecycleHistory: [],
  };
}

function pickRandom(exclude?: string): string {
  let key: string;
  do {
    key = PROFILE_KEYS[Math.floor(Math.random() * PROFILE_KEYS.length)];
  } while (key === exclude && PROFILE_KEYS.length > 1);
  return key;
}

interface FormState {
  key: string;
  design: PotteryDesign;
  assembly: AssemblyResult;
}

function buildFormState(key: string): FormState {
  const profile = PROFILES[key];
  const design = buildDesignFromProfile(key, profile);
  const assembly = composeAssembly(design);
  return { key, design, assembly };
}

export function FormSpinner() {
  const [current, setCurrent] = useState<FormState>(() => buildFormState(pickRandom()));
  const [fading, setFading] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const spin = useCallback(() => {
    setFading(true);
    setTimeout(() => {
      setCurrent((prev) => buildFormState(pickRandom(prev.key)));
      setFading(false);
    }, 150);
  }, []);

  const startTimer = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const delay = 2000 + Math.random() * 3000;
    timerRef.current = setTimeout(() => {
      spin();
      startTimer();
    }, delay);
  }, [spin]);

  useEffect(() => {
    startTimer();
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [startTimer]);

  const handleClick = useCallback(() => {
    spin();
    startTimer();
  }, [spin, startTimer]);

  const { design, assembly } = current;
  const p = assembly.profiles[0];

  const ribProps = useMemo(() => {
    if (!p || p.innerWall.length < 2) return null;
    // Skip rib for walls under 1 inch
    const ys = p.innerWall.map(([, y]) => y);
    if (Math.max(...ys) - Math.min(...ys) < 25.4) return null;
    return {
      outerWall: p.outerWall,
      innerWall: p.innerWall,
      footHeight: design.foot.heightMm,
      floorThickness: design.vessel.floorThicknessMm,
      footOuterRadius: design.foot.diameterMm / 2,
      rimDiameter: design.vessel.rimDiameterMm,
      wallThickness: design.vessel.wallThicknessMm,
      formName: design.meta.name,
    };
  }, [p, design]);

  return (
    <div className="w-full">
      {/* Searchbar row */}
      <div className="flex items-center gap-2 max-w-md mx-auto mb-6">
        <button
          onClick={handleClick}
          className="shrink-0 w-9 h-9 flex items-center justify-center rounded-sm border border-[var(--border)] bg-[var(--paper)] text-[var(--text)] hover:bg-[var(--border)] transition-colors cursor-pointer"
          aria-label="Show random form"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={fading ? 'animate-spin' : ''}
          >
            <path d="M1.5 8a6.5 6.5 0 0 1 11.48-4.17" />
            <path d="M14.5 8a6.5 6.5 0 0 1-11.48 4.17" />
            <polyline points="13 1.5 13 4.5 10 4.5" />
            <polyline points="3 14.5 3 11.5 6 11.5" />
          </svg>
        </button>
        <div className="flex-1 h-9 flex items-center px-3 rounded-sm border border-[var(--border)] bg-[var(--paper)] font-[family-name:var(--font-ibm-plex-mono)] text-sm text-[var(--text)] truncate">
          {design.meta.name}
        </div>
      </div>

      {/* Cross-section + Rib side by side */}
      <div
        className="grid grid-cols-1 md:grid-cols-2 gap-4 transition-opacity duration-150"
        style={{ opacity: fading ? 0 : 1 }}
      >
        <div className="flex items-center justify-center bg-[var(--paper)] border border-[var(--border)] rounded-sm p-2 aspect-square">
          <CrossSection
            assembly={assembly}
            rimTypeKey={design.rim.typeKey}
            wallThickness={design.vessel.wallThicknessMm}
            rimLipHeight={design.rim.lipHeightMm}
            rimOverhang={design.rim.overHangMm}
            rimFlare={design.rim.flareMm}
            rimCustomPath={design.rim.customPath}
            perforations={design.vessel.perforations}
            width={300}
            height={300}
          />
        </div>

        <div className="flex items-center justify-center bg-[var(--paper)] border border-[var(--border)] rounded-sm p-2 aspect-square">
          {ribProps && (
            <RibSilhouette
              {...ribProps}
              width={300}
              height={300}
            />
          )}
        </div>
      </div>
    </div>
  );
}
