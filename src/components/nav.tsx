'use client';

import Link from 'next/link';
import { useTheme } from '@/hooks/use-theme';

export function Nav() {
  const { theme, toggleTheme } = useTheme();

  return (
    <nav className="flex items-center justify-between px-4 py-2 border-b border-[var(--border)] bg-[var(--surface)]" data-print-hide>
      <Link
        href="/"
        className="font-[family-name:var(--font-fraunces)] text-sm text-[var(--text)]"
      >
        Formbook
      </Link>
      <div className="flex items-center gap-3">
        <Link
          href="/library"
          className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] hover:text-[var(--text)]"
        >
          Library
        </Link>
        <button
          onClick={toggleTheme}
          className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
        >
          {theme === 'light' ? 'Dark' : 'Light'}
        </button>
      </div>
    </nav>
  );
}
