'use client';

import { useReducer, useMemo, useState, useCallback, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { track } from '@vercel/analytics';
import type {
  PotteryDesign,
  DesignAction,
  AssemblyResult,
  VolumeResult,
} from '@/lib/geometry/types';
import { designReducer } from '@/lib/geometry/reducer';
import { composeAssembly, createDefaultDesign } from '@/lib/geometry/assembly';
import { computeVolumes } from '@/lib/geometry/volumes';
import { wallThicknessFn } from '@/lib/geometry/curves';
import { exportComposedSvgString } from '@/lib/export/composed-page';
import { generateRibSVG, generateFabricationGuide, getFabricationPreset, type RibBowlGeometry, type RibDesignParams } from '@/lib/export/rib-tool';
import { createClient } from '@/lib/supabase/client';
import { serialize } from '@/lib/utils/design-serializer';
import { type ActiveView, VIEW_MIGRATION } from '@/lib/views';

const SESSION_KEY = 'formbook-design-state';

export interface UseDesignReturn {
  design: PotteryDesign;
  dispatch: React.Dispatch<DesignAction>;
  assembly: AssemblyResult;
  volumes: VolumeResult;
  units: 'mm' | 'in';
  setUnits: (u: 'mm' | 'in') => void;
  fmt: (mm: number) => string;
  showDims: boolean;
  setShowDims: (v: boolean) => void;
  activeView: ActiveView;
  setActiveView: (v: ActiveView) => void;
  saveEntry: () => Promise<void>;
  isSaving: boolean;
  lastSaved: Date | null;
  hasUnsavedChanges: boolean;
  isAuthenticated: boolean;
  saveError: string | null;
  isPublic: boolean;
  togglePublic: () => Promise<void>;
  exportComposedPng: () => Promise<void>;
  exportComposedSvg: () => Promise<void>;
  needsRib: boolean;
  exportRibTool: (presetId: string) => void;
  exportSTL: () => void;
  exportPrint: () => void;
}

export function useDesign(initialDesign?: PotteryDesign): UseDesignReturn {
  const router = useRouter();
  const [design, dispatch] = useReducer(
    designReducer,
    initialDesign ?? createDefaultDesign(),
  );

  const [activeView, setActiveView] = useState<ActiveView>('composed');
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [units, setUnits] = useState<'mm' | 'in'>('in');
  const [showDims, setShowDims] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isPublic, setIsPublic] = useState(false);

  const lastSavedVersion = useRef(design.meta.updatedAt);
  const hasUnsavedChanges = design.meta.updatedAt !== lastSavedVersion.current;

  useEffect(() => {
    if (lastSaved) {
      lastSavedVersion.current = design.meta.updatedAt;
    }
  }, [lastSaved, design.meta.updatedAt]);

  // Check auth state on mount and listen for changes
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      setIsAuthenticated(!!user);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(!!session?.user);
    });

    return () => subscription.unsubscribe();
  }, []);

  const assembly = useMemo((): AssemblyResult => {
    try {
      return composeAssembly(design);
    } catch {
      return {
        profiles: [],
        footGeometry: { style: 'trimmed', outerPath: [], innerPath: [] },
        isFlat: false,
      };
    }
  }, [design.vessel, design.foot, design.rim, design.lid, design.handle, design.spout, design.companions, design.setConfig]);

  const volumes = useMemo((): VolumeResult => {
    if (assembly.profiles.length === 0) {
      return {
        interiorMl: 0,
        firedInteriorMl: 0,
        wallCm3: 0,
        clayWeightG: 0,
        glazeAreaCm2: 0,
        cgHeightMm: 0,
      };
    }

    // Use the first profile's outerWall — already scaled by composeAssembly
    const scaledOuter = assembly.profiles[0].outerWall;

    const wtProfile = design.vessel.wallThicknessProfile;
    const wt: number | ((normH: number) => number) = wtProfile?.length
      ? wallThicknessFn(wtProfile)
      : design.vessel.wallThicknessMm;

    const result = computeVolumes(
      {
        outer: scaledOuter,
        wallThickness: wt,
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
  }, [assembly, design.vessel.wallThicknessMm, design.vessel.floorThicknessMm, design.foot.diameterMm, design.foot.innerDiameterMm, design.foot.heightMm, design.clayBody.shrinkage, design.clayBody.density]);

  // Rib tool only makes sense for walls at least 1 inch (25.4mm) tall
  const needsRib = useMemo(() => {
    const primary = assembly.profiles[0];
    if (!primary || primary.innerWall.length < 2) return false;
    const ys = primary.innerWall.map(([, y]) => y);
    const wallH = Math.max(...ys) - Math.min(...ys);
    return wallH >= 25.4;
  }, [assembly]);

  const fmt = useCallback(
    (mm: number): string => {
      if (units === 'in') {
        return `${(mm / 25.4).toFixed(2)}in`;
      }
      return `${mm.toFixed(1)}mm`;
    },
    [units],
  );

  const getComposedSvgString = useCallback(async (): Promise<string | null> => {
    const svgEl = document.querySelector('[data-composed-page]') as SVGSVGElement | null;
    if (!svgEl) return null;
    const theme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    return exportComposedSvgString(svgEl, theme as 'light' | 'dark');
  }, []);

  const downloadBlob = useCallback((blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const saveEntry = useCallback(async () => {
    setSaveError(null);

    // If not authenticated, persist to sessionStorage and redirect
    if (!isAuthenticated) {
      try {
        sessionStorage.setItem(SESSION_KEY, serialize(design));
      } catch {
        // sessionStorage may be full or unavailable
      }
      router.push('/auth?returnTo=/design');
      return;
    }

    setIsSaving(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const composedSvg = await getComposedSvgString() || '';

      const entry = {
        user_id: user.id,
        name: design.meta.name,
        design: design,
        composed_svg: composedSvg || null,
        inspiration_url: design.inspirationUrl || null,
        fired_photo_path: design.firedPhotoUrl || null,
        fired_photos: design.firedPhotos?.length ? design.firedPhotos : [],
        inspo_photos: design.inspoPhotos?.length ? design.inspoPhotos : [],
        forked_from: design.forkedFrom || null,
        lifecycle_stage: design.lifecycleStage ?? 'throwing',
        lifecycle_history: design.lifecycleHistory ?? [],
        updated_at: new Date().toISOString(),
      };

      if (design.id) {
        const { error } = await supabase.from('entries').update(entry).eq('id', design.id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from('entries')
          .insert(entry)
          .select('id')
          .single();
        if (error) throw error;
        if (data) {
          dispatch({ type: 'SET_ENTRY_ID', id: data.id });
        }
      }

      lastSavedVersion.current = design.meta.updatedAt;
      setLastSaved(new Date());
      track('entry_created', { name: design.meta.name });
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setIsSaving(false);
    }
  }, [design, isAuthenticated, getComposedSvgString, router]);

  const exportComposedSvg = useCallback(async () => {
    const svgString = await getComposedSvgString();
    if (!svgString) return;
    const blob = new Blob([svgString], { type: 'image/svg+xml' });
    downloadBlob(blob, `${design.meta.name || 'formbook'}.svg`);
    track('entry_exported_svg');
  }, [design.meta.name, getComposedSvgString, downloadBlob]);

  const exportComposedPng = useCallback(async () => {
    const svgString = await getComposedSvgString();
    if (!svgString) return;
    const { svgToPng } = await import('@/lib/export/screenshot');
    const pngBlob = await svgToPng(svgString);
    downloadBlob(pngBlob, `${design.meta.name || 'formbook'}.png`);
    track('entry_exported_png');
  }, [design.meta.name, getComposedSvgString, downloadBlob]);

  const exportRibTool = useCallback((presetId: string) => {
    const primary = assembly.profiles[0];
    if (!primary) return;

    const preset = getFabricationPreset(presetId);

    // Rib tool is a physical tool for shaping wet clay — dimensions must be
    // pre-shrinkage (throwing size), not the fired target the user entered.
    const gs = design.clayBody.shrinkage > 0 ? 1 / (1 - design.clayBody.shrinkage) : 1;
    const scaleProfile = (pts: typeof primary.innerWall) =>
      pts.map(([r, h]): [number, number] => [r * gs, h * gs]);

    const bowl: RibBowlGeometry = {
      footH: design.foot.heightMm * gs,
      floorT: design.vessel.floorThicknessMm * gs,
      inner: scaleProfile(primary.innerWall),
      outer: scaleProfile(primary.outerWall),
      footOuter: (design.foot.diameterMm / 2) * gs,
      rim: design.vessel.rimDiameterMm * gs,
    };

    const params: RibDesignParams = {
      name: design.meta.name,
      wallThickness: design.vessel.wallThicknessMm,
    };

    const ribGap = 50.8;
    const svgString = generateRibSVG([bowl], params, ribGap, preset.spec, { laser: true });
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml' });
    downloadBlob(svgBlob, `${design.meta.name || 'rib'}-rib.svg`);

    const guideText = generateFabricationGuide(preset, params, ribGap);
    const guideBlob = new Blob([guideText], { type: 'text/plain' });
    setTimeout(() => downloadBlob(guideBlob, `${design.meta.name || 'rib'}-fabrication-guide.txt`), 150);

    track('entry_exported_rib', { preset: presetId });
  }, [assembly, design, downloadBlob]);

  const exportSTL = useCallback(() => {
    const primary = assembly.profiles[0];
    if (!primary?.outerWall.length) return;
    import('@/lib/export/stl').then(({ profileToSTL }) => {
      const buf = profileToSTL(primary.outerWall);
      const blob = new Blob([buf], { type: 'application/octet-stream' });
      downloadBlob(blob, `${design.meta.name || 'formbook'}.stl`);
      track('entry_exported_stl');
    });
  }, [assembly, design.meta.name, downloadBlob]);

  const exportPrint = useCallback(() => {
    window.print();
  }, []);

  const togglePublic = useCallback(async () => {
    if (!isAuthenticated || !design.id) return;
    const newValue = !isPublic;
    const supabase = createClient();
    const { error } = await supabase
      .from('entries')
      .update({ is_public: newValue })
      .eq('id', design.id);
    if (!error) {
      setIsPublic(newValue);

      // Notify subscribers when entry becomes public
      if (newValue) {
        const { data: { user } } = await supabase.auth.getUser();
        const { data: profile } = await supabase
          .from('profiles')
          .select('display_name, username')
          .eq('id', user?.id ?? '')
          .single();

        fetch('/api/notifications', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'new_entry',
            payload: {
              entry_id: design.id,
              entry_name: design.meta.name,
              artist_name: profile?.display_name || profile?.username || 'Anonymous',
              artist_id: user?.id,
              category: design.vessel.profileKey,
            },
          }),
        }).catch(() => { /* notification delivery is best-effort */ });
      }
    }
  }, [isAuthenticated, design.id, design.meta.name, design.vessel.profileKey, isPublic]);

  // Load is_public state when entry is loaded
  useEffect(() => {
    if (!design.id) return;
    const supabase = createClient();
    supabase
      .from('entries')
      .select('is_public')
      .eq('id', design.id)
      .single()
      .then(({ data }) => {
        if (data) setIsPublic(!!data.is_public);
      });
  }, [design.id]);

  return {
    design,
    dispatch,
    assembly,
    volumes,
    units,
    setUnits,
    fmt,
    showDims,
    setShowDims,
    activeView,
    setActiveView,
    saveEntry,
    isSaving,
    lastSaved,
    hasUnsavedChanges,
    isAuthenticated,
    saveError,
    isPublic,
    togglePublic,
    exportComposedPng,
    exportComposedSvg,
    needsRib,
    exportRibTool,
    exportSTL,
    exportPrint,
  };
}
