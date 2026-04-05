'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTheme } from '@/hooks/use-theme';
import { createClient } from '@/lib/supabase/client';
import { Avatar } from '@/components/avatar';
import { NotificationBell } from '@/components/notification-bell';

export function Nav() {
  const { theme, toggleTheme } = useTheme();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [profileUsername, setProfileUsername] = useState<string | null>(null);
  const [avatarPath, setAvatarPath] = useState<string | null>(null);
  const router = useRouter();

  const handleSignOut = useCallback(async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/');
  }, [router]);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      setIsAuthenticated(!!user);
      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('username, avatar_path')
          .eq('id', user.id)
          .single();
        if (profile) {
          setProfileUsername(profile.username);
          setAvatarPath(profile.avatar_path);
        }
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(!!session?.user);
    });

    return () => subscription.unsubscribe();
  }, []);

  return (
    <nav className="sticky top-0 z-20 flex items-center justify-between px-4 py-2 border-b border-[var(--border)] bg-[var(--surface)]" data-print-hide>
      <Link
        href="/"
        className="font-[family-name:var(--font-fraunces)] text-base text-[var(--text)]"
      >
        Formbook
      </Link>
      <div className="flex items-center gap-3">
        <Link
          href="/design"
          className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] hover:text-[var(--text)]"
        >
          Design
        </Link>
        <Link
          href="/feed"
          className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] hover:text-[var(--text)]"
        >
          Feed
        </Link>
        <Link
          href="/library"
          className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] hover:text-[var(--text)]"
        >
          Library
        </Link>
        {isAuthenticated && (
          <>
            <NotificationBell />
            {profileUsername && (
              <Link
                href={`/profile/${profileUsername}`}
                className="flex items-center"
              >
                <Avatar avatarPath={avatarPath} displayName={profileUsername} size="sm" />
              </Link>
            )}
            <Link
              href="/settings"
              className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] hover:text-[var(--text)]"
            >
              Settings
            </Link>
            <button
              onClick={handleSignOut}
              className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
            >
              Sign out
            </button>
          </>
        )}
        <button
          onClick={toggleTheme}
          className="text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer p-1"
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
        >
          {theme === 'light' ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="5" />
              <line x1="12" y1="1" x2="12" y2="3" />
              <line x1="12" y1="21" x2="12" y2="23" />
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
              <line x1="1" y1="12" x2="3" y2="12" />
              <line x1="21" y1="12" x2="23" y2="12" />
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
              <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
            </svg>
          )}
        </button>
      </div>
    </nav>
  );
}
