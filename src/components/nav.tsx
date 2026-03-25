'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTheme } from '@/hooks/use-theme';
import { createClient } from '@/lib/supabase/client';

export function Nav() {
  const { theme, toggleTheme } = useTheme();
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      setIsAuthenticated(!!user);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(!!session?.user);
    });

    return () => subscription.unsubscribe();
  }, []);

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
          href="/design"
          className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] hover:text-[var(--text)]"
        >
          Design
        </Link>
        <Link
          href="/feed"
          className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] hover:text-[var(--text)]"
        >
          Feed
        </Link>
        <Link
          href="/library"
          className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] hover:text-[var(--text)]"
        >
          Library
        </Link>
        {isAuthenticated && (
          <Link
            href="/settings"
            className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] hover:text-[var(--text)]"
          >
            Settings
          </Link>
        )}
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
