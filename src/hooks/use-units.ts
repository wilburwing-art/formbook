'use client';

import { useState, useCallback } from 'react';
import { formatDimension, mmToIn } from '@/lib/utils/units';

type UnitSystem = 'mm' | 'in';

const STORAGE_KEY = 'formbook-units';

function getStoredUnits(): UnitSystem {
  if (typeof window === 'undefined') return 'mm';
  return (localStorage.getItem(STORAGE_KEY) as UnitSystem | null) ?? 'mm';
}

export function useUnits() {
  const [units, setUnitsState] = useState<UnitSystem>(getStoredUnits);

  const setUnits = useCallback((u: UnitSystem) => {
    setUnitsState(u);
    localStorage.setItem(STORAGE_KEY, u);
  }, []);

  const fmt = useCallback(
    (mm: number): string => {
      if (units === 'in') {
        return formatDimension(mmToIn(mm), 'in');
      }
      return formatDimension(mm, 'mm');
    },
    [units],
  );

  return { units, setUnits, fmt };
}
