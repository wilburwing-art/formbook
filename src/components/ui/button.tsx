import type { ButtonHTMLAttributes } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md';
}

export function Button({
  variant = 'secondary',
  size = 'md',
  className = '',
  children,
  ...props
}: ButtonProps) {
  const base =
    'font-[family-name:var(--font-ibm-plex-mono)] rounded-sm transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    primary:
      'bg-[var(--ink)] text-[var(--paper)] hover:opacity-90',
    secondary:
      'border border-[var(--border)] text-[var(--text)] hover:bg-[var(--border)]',
    ghost:
      'text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--border)]',
  };

  const sizes = {
    sm: 'text-[10px] px-2 py-1',
    md: 'text-xs px-3 py-1.5',
  };

  return (
    <button
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
