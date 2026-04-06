'use client';

import { useContext, createContext } from 'react';

/** Context providing a mm→display formatter. Defaults to mm display. */
export const UnitFormatContext = createContext<(mm: number) => string>(
  (mm) => `${mm.toFixed(1)}mm`,
);

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  /** Custom display formatter. Overrides unit-based formatting when provided. */
  formatValue?: (value: number) => string;
  onChange: (value: number) => void;
  className?: string;
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  formatValue,
  onChange,
  className = '',
}: SliderProps) {
  const fmt = useContext(UnitFormatContext);
  // Custom formatter takes precedence, then unit-based, then context formatter.
  const display = formatValue
    ? formatValue(value)
    : unit === '' ? String(value) : unit != null ? `${value}${unit}` : fmt(value);

  return (
    <label className={`flex flex-col gap-1 ${className}`}>
      <span className="flex justify-between text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]">
        <span>{label}</span>
        <span>{display}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label}
        className="w-full h-1 appearance-none bg-[var(--border)] rounded-sm accent-[var(--accent)] cursor-pointer"
      />
    </label>
  );
}
