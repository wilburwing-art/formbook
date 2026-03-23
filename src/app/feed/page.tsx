'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { EntryCard, type EntryCardData } from '@/components/entry-card';
import { useBookmarks } from '@/hooks/use-bookmarks';

export default function FeedPage() {
  const [entries, setEntries] = useState<EntryCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const { isBookmarked, toggleBookmark, isAuthenticated } = useBookmarks();

  useEffect(() => {
    async function load() {
      const supabase = createClient();

      const { data } = await supabase
        .from('entries')
        .select(`
          id, name, design, composed_svg, fired_photo_path, updated_at,
          profiles!entries_profile_id_fkey ( username, display_name )
        `)
        .eq('is_public', true)
        .order('updated_at', { ascending: false })
        .limit(50);

      if (data) {
        setEntries(
          data.map((row) => {
            const profile = row.profiles as unknown as { username: string; display_name: string } | null;
            return {
              id: row.id,
              name: row.name,
              design: row.design as Record<string, unknown>,
              composed_svg: row.composed_svg,
              fired_photo_path: row.fired_photo_path,
              updated_at: row.updated_at,
              author: profile ? { username: profile.username, display_name: profile.display_name } : undefined,
            };
          }),
        );
      }
      setLoading(false);
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--paper)]">
        <header className="px-4 py-3 border-b border-[var(--border)]">
          <div className="h-5 w-12 bg-[var(--border)] rounded animate-pulse" />
        </header>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 px-4 py-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="border border-[var(--border)] rounded-sm overflow-hidden">
              <div className="aspect-[3/4] bg-[var(--border)] animate-pulse" />
              <div className="px-2 py-1.5 border-t border-[var(--border)] space-y-1">
                <div className="h-3 w-20 bg-[var(--border)] rounded animate-pulse" />
                <div className="h-2 w-14 bg-[var(--border)] rounded animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--paper)]">
      <header className="px-4 py-3 border-b border-[var(--border)]">
        <h1 className="font-[family-name:var(--font-fraunces)] text-base text-[var(--text)]">
          Feed
        </h1>
      </header>

      {entries.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20">
          <p className="text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
            No public forms yet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 px-4 py-4 pb-8">
          {entries.map((entry) => (
            <EntryCard
              key={entry.id}
              entry={entry}
              showAuthor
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
