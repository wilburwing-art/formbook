'use client';

interface CheckboxProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  className?: string;
}

export function Checkbox({
  label,
  checked,
  onChange,
  className = '',
}: CheckboxProps) {
  return (
    <label className={`flex items-center gap-2 cursor-pointer ${className}`}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="w-3.5 h-3.5 accent-[var(--accent)] cursor-pointer"
      />
      <span className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text)]">
        {label}
      </span>
    </label>
  );
}
