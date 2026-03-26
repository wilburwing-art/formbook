'use client';

interface ToggleGroupProps<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export function ToggleGroup<T extends string>({
  options,
  value,
  onChange,
  className = '',
}: ToggleGroupProps<T>) {
  return (
    <div
      className={`inline-flex border border-[var(--border)] rounded-sm overflow-x-auto scrollbar-hide ${className}`}
    >
      {options.map((opt) => (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          className={`shrink-0 text-[10px] px-2.5 py-1 font-[family-name:var(--font-ibm-plex-mono)] transition-colors cursor-pointer ${
            opt.value === value
              ? 'bg-[var(--ink)] text-[var(--paper)]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--border)]'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
