interface StatProps {
  label: string;
  value: string;
  warning?: boolean;
  className?: string;
}

export function Stat({ label, value, warning = false, className = '' }: StatProps) {
  return (
    <div className={`flex flex-col gap-0.5 ${className}`}>
      <span className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)] uppercase tracking-wide">
        {label}
      </span>
      <span
        className={`text-sm font-[family-name:var(--font-ibm-plex-mono)] ${
          warning ? 'text-[var(--accent)]' : 'text-[var(--text)]'
        }`}
      >
        {value}
      </span>
    </div>
  );
}
