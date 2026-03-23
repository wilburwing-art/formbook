'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { EntryCard, type EntryCardData } from '@/components/entry-card';
import { useBookmarks } from '@/hooks/use-bookmarks';

interface ProfileData {
  display_name: string;
  bio: string;
  username: string;
}

export default function ProfilePage() {
  const params = useParams();
  const username = params.username as string;

  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [entries, setEntries] = useState<EntryCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const { isBookmarked, toggleBookmark, isAuthenticated } = useBookmarks();

  useEffect(() => {
    async function load() {
      const supabase = createClient();

      // Load profile
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('id, username, display_name, bio')
        .eq('username', username)
        .single();

      if (profileError || !profileData) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      setProfile({
        display_name: profileData.display_name,
        bio: profileData.bio,
        username: profileData.username,
      });

      // Load public entries by this user
      const { data: entryData } = await supabase
        .from('entries')
        .select('id, name, design, composed_svg, fired_photo_path, updated_at')
        .eq('user_id', profileData.id)
        .eq('is_public', true)
        .order('updated_at', { ascending: false });

      if (entryData) {
        setEntries(
          entryData.map((row) => ({
            id: row.id,
            name: row.name,
            design: row.design as Record<string, unknown>,
            composed_svg: row.composed_svg,
            fired_photo_path: row.fired_photo_path,
            updated_at: row.updated_at,
          })),
        );
      }
      setLoading(false);
    }
    load();
  }, [username]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--paper)]">
        <div className="px-4 py-8">
          <div className="h-6 w-32 bg-[var(--border)] rounded animate-pulse mb-2" />
          <div className="h-4 w-48 bg-[var(--border)] rounded animate-pulse" />
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="min-h-screen bg-[var(--paper)] flex items-center justify-center">
        <p className="text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
          Profile not found.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--paper)]">
      <header className="px-4 py-6 border-b border-[var(--border)]">
        <h1 className="font-[family-name:var(--font-fraunces)] text-lg text-[var(--text)]">
          {profile?.display_name || profile?.username}
        </h1>
        {profile?.bio && (
          <p className="mt-1 text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]">
            {profile.bio}
          </p>
        )}
      </header>

      {entries.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20">
          <p className="text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
            No public forms.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 px-4 py-4 pb-8">
          {entries.map((entry) => (
            <EntryCard
              key={entry.id}
              entry={entry}
              isBookmarked={isBookmarked(entry.id)}
              onToggleBookmark={toggleBookmark}
              isAuthenticated={isAuthenticated}
            />
          ))}
        </div>
      )}
    </div>
  );
}
