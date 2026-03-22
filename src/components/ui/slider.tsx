'use client';

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
  className?: string;
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = 'mm',
  onChange,
  className = '',
}: SliderProps) {
  return (
    <label className={`flex flex-col gap-1 ${className}`}>
      <span className="flex justify-between text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]">
        <span>{label}</span>
        <span>
          {value}
          {unit}
        </span>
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
