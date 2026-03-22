import type { HTMLAttributes } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padding?: 'sm' | 'md';
}

export function Card({
  padding = 'md',
  className = '',
  children,
  ...props
}: CardProps) {
  const paddings = {
    sm: 'p-2',
    md: 'p-3',
  };

  return (
    <div
      className={`bg-[var(--surface)] border border-[var(--border)] rounded-sm ${paddings[padding]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
