'use client';

import { useState } from 'react';

interface InfoDisclosureProps {
  children: React.ReactNode;
  className?: string;
}

export function InfoDisclosure({ children, className = '' }: InfoDisclosureProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer flex items-center gap-1 transition-colors"
        aria-expanded={open}
      >
        <span className="inline-block w-3.5 h-3.5 text-center leading-[14px] border border-current rounded-full text-[9px]">
          i
        </span>
        {open ? 'Hide info' : 'How this works'}
      </button>
      {open && (
        <div className="mt-2 p-2.5 text-[11px] leading-[16px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] bg-[var(--surface)] border border-[var(--border)] rounded-sm">
          {children}
        </div>
      )}
    </div>
  );
}
