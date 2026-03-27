'use client';

import type { TextareaHTMLAttributes } from 'react';

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
}

export function Textarea({ label, className = '', ...props }: TextareaProps) {
  return (
    <label className="flex flex-col gap-1">
      {label && (
        <span className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]">
          {label}
        </span>
      )}
      <textarea
        className={`w-full px-2 py-1.5 text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text)] bg-[var(--surface)] border border-[var(--border)] rounded-sm resize-y focus:outline-none focus:border-[var(--accent)] ${className}`}
        {...props}
      />
    </label>
  );
}
