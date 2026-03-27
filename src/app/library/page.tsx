'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { ToggleGroup } from '@/components/ui/toggle-group';
import { EntryCard, type EntryCardData } from '@/components/entry-card';
import { SketchbookView, type SketchbookEntry } from '@/components/sketchbook-view';
import { getPublicUrl } from '@/lib/supabase/storage';

interface LibraryEntry {
  id: string;
  name: string;
  design: Record<string, unknown>;
  composed_svg: string | null;
  fired_photo_path: string | null;
  updated_at: string;
}

type Tab = 'mine' | 'saved';

export default function LibraryPage() {
  const router = useRouter();
  const [entries, setEntries] = useState<LibraryEntry[]>([]);
  const [savedEntries, setSavedEntries] = useState<EntryCardData[] | null>(null);
  const [savedLoading, setSavedLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<Tab>('mine');
  const [viewMode, setViewMode] = useState<'grid' | 'sketchbook'>('grid');

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        router.push(`/auth?returnTo=${encodeURIComponent('/library')}`);
        return;
      }

      const { data, error } = await supabase
        .from('entries')
        .select('id, name, design, composed_svg, fired_photo_path, forked_from, updated_at')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false });

      if (error) {
        setLoadError(error.message);
      } else {
        setEntries((data as LibraryEntry[]) ?? []);
      }
      setLoading(false);
    }
    load();
  }, [router]);

  const loadSaved = useCallback(async () => {
    if (savedEntries !== null) return; // already loaded
    setSavedLoading(true);

    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setSavedLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('bookmarks')
      .select(`
        entry_id,
        entries (
          id, name, design, composed_svg, fired_photo_path, updated_at,
          profiles!entries_profile_id_fkey ( username, display_name )
        )
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      setLoadError(error.message);
      setSavedLoading(false);
      return;
    }

    const mapped: EntryCardData[] = (data ?? [])
      .filter((row) => row.entries !== null)
      .map((row) => {
        const e = row.entries as unknown as {
          id: string;
          name: string;
          design: Record<string, unknown>;
          composed_svg: string | null;
          fired_photo_path: string | null;
          updated_at: string;
          profiles: { username: string; display_name: string } | null;
        };
        return {
          id: e.id,
          name: e.name,
          design: e.design,
          composed_svg: e.composed_svg,
          fired_photo_path: e.fired_photo_path,
          updated_at: e.updated_at,
          author: e.profiles
            ? { username: e.profiles.username, display_name: e.profiles.display_name }
            : undefined,
        };
      });

    setSavedEntries(mapped);
    setSavedLoading(false);
  }, [savedEntries]);

  function handleTabChange(next: Tab) {
    setTab(next);
    if (next === 'saved') {
      loadSaved();
    }
  }

  async function handleUnbookmark(entryId: string) {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    setSavedEntries((prev) => prev?.filter((e) => e.id !== entryId) ?? null);

    await supabase
      .from('bookmarks')
      .delete()
      .eq('user_id', user.id)
      .eq('entry_id', entryId);
  }

  async function deleteEntry(id: string, name: string) {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    const supabase = createClient();
    const { error } = await supabase.from('entries').delete().eq('id', id);
    if (error) {
      setLoadError(error.message);
    } else {
      setEntries((prev) => prev.filter((e) => e.id !== id));
    }
  }

  function filterBySearch<T extends { name: string; design: Record<string, unknown> }>(items: T[]): T[] {
    if (!search) return items;
    const q = search.toLowerCase();
    return items.filter((e) => {
      const clayName = (e.design as { clayBody?: { name?: string } })?.clayBody?.name ?? '';
      const glazeNames = ((e.design as { glazes?: { name: string }[] })?.glazes ?? [])
        .map((g) => g.name.toLowerCase())
        .join(' ');
      return (
        e.name.toLowerCase().includes(q) ||
        clayName.toLowerCase().includes(q) ||
        glazeNames.includes(q)
      );
    });
  }

  const filteredMine = filterBySearch(entries);
  const filteredSaved = savedEntries ? filterBySearch(savedEntries) : [];

  if (loading) {
    return <LibrarySkeleton />;
  }

  return (
    <div className="min-h-screen bg-[var(--paper)]">
      <header className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)]">
        <h1 className="font-[family-name:var(--font-fraunces)] text-base text-[var(--text)]">
          Library
        </h1>
        <Button size="sm" onClick={() => router.push('/design')}>
          New form
        </Button>
      </header>

      <div className="px-4 py-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
        <ToggleGroup
          options={[
            { value: 'mine' as Tab, label: 'My Forms' },
            { value: 'saved' as Tab, label: 'Saved' },
          ]}
          value={tab}
          onChange={handleTabChange}
        />
        <input
          type="text"
          placeholder="Search forms..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-xs px-2 py-1 text-xs font-[family-name:var(--font-ibm-plex-mono)] border border-[var(--border)] rounded-sm bg-[var(--surface)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
        />
        {tab === 'mine' && (
          <div className="flex gap-1 shrink-0">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-sm border transition-colors cursor-pointer ${viewMode === 'grid' ? 'bg-[var(--ink)] text-[var(--paper)] border-[var(--ink)]' : 'text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--ink)]'}`}
              aria-label="Grid view"
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
                <rect x="0" y="0" width="5" height="5" rx="0.5" />
                <rect x="7" y="0" width="5" height="5" rx="0.5" />
                <rect x="0" y="7" width="5" height="5" rx="0.5" />
                <rect x="7" y="7" width="5" height="5" rx="0.5" />
              </svg>
            </button>
            <button
              onClick={() => setViewMode('sketchbook')}
              className={`p-1.5 rounded-sm border transition-colors cursor-pointer ${viewMode === 'sketchbook' ? 'bg-[var(--ink)] text-[var(--paper)] border-[var(--ink)]' : 'text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--ink)]'}`}
              aria-label="Sketchbook view"
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
                <rect x="0" y="0" width="4" height="6" rx="0.5" transform="rotate(-5 2 3)" />
                <rect x="5" y="1" width="5" height="4" rx="0.5" transform="rotate(3 7.5 3)" />
                <rect x="1" y="7" width="6" height="4" rx="0.5" transform="rotate(2 4 9)" />
                <rect x="8" y="6" width="3" height="5" rx="0.5" transform="rotate(-4 9.5 8.5)" />
              </svg>
            </button>
          </div>
        )}
      </div>

      {loadError && (
        <div className="mx-4 mb-3 px-3 py-2 text-xs font-[family-name:var(--font-ibm-plex-mono)] text-red-600 dark:text-red-400 border border-red-300 dark:border-red-800 rounded-sm flex items-center justify-between">
          <span>Failed to load entries: {loadError}</span>
          <button
            onClick={() => setLoadError(null)}
            className="ml-2 text-[13px] underline cursor-pointer"
          >
            dismiss
          </button>
        </div>
      )}

      {tab === 'mine' ? (
        filteredMine.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <p className="text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
              {entries.length === 0 ? 'No forms yet. Create your first one.' : 'No results.'}
            </p>
            {entries.length === 0 && (
              <Button size="sm" onClick={() => router.push('/design')}>
                Create first form
              </Button>
            )}
          </div>
        ) : viewMode === 'sketchbook' ? (
          <SketchbookView
            entries={filteredMine.map((e): SketchbookEntry => ({
              id: e.id,
              name: e.name,
              composed_svg: e.composed_svg,
              lifecycle_stage: (e.design as Record<string, unknown>).lifecycleStage as string | undefined,
              updated_at: e.updated_at,
              clay_name: ((e.design as Record<string, unknown>).clayBody as Record<string, unknown> | undefined)?.name as string | undefined,
            }))}
            className="px-4 pb-8"
          />
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 px-4 pb-8">
            {filteredMine.map((entry) => (
              <div
                key={entry.id}
                onClick={() => router.push(`/design?id=${entry.id}`)}
                className="group relative flex flex-col border border-[var(--border)] rounded-sm overflow-hidden cursor-pointer hover:border-[var(--accent)] transition-colors text-left"
              >
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteEntry(entry.id, entry.name);
                  }}
                  className="absolute top-1 right-1 z-10 w-5 h-5 flex items-center justify-center rounded-sm bg-[var(--paper)] border border-[var(--border)] text-[var(--text-muted)] hover:text-red-600 hover:border-red-300 dark:hover:text-red-400 dark:hover:border-red-800 transition-colors opacity-0 group-hover:opacity-100 touch:opacity-100 [@media(pointer:coarse)]:opacity-100"
                  aria-label={`Delete ${entry.name}`}
                >
                  <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                    <line x1="2" y1="2" x2="8" y2="8" />
                    <line x1="8" y1="2" x2="2" y2="8" />
                  </svg>
                </button>
                <div className="aspect-[3/4] bg-[var(--paper-warm)] flex items-center justify-center p-2 overflow-hidden">
                  {entry.fired_photo_path ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={getPublicUrl(entry.fired_photo_path)}
                      alt={entry.name}
                      className="w-full h-full object-cover"
                    />
                  ) : entry.composed_svg ? (
                    <div
                      className="w-full h-full"
                      dangerouslySetInnerHTML={{ __html: entry.composed_svg }}
                    />
                  ) : (
                    <div className="w-full h-full border border-dashed border-[var(--ink-faint)] flex items-center justify-center">
                      <span className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--ink-faint)]">
                        {entry.name}
                      </span>
                    </div>
                  )}
                </div>
                <div className="px-2 py-1.5 border-t border-[var(--border)]">
                  <p className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text)] truncate">
                    {entry.name}
                  </p>
                  <p className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
                    {new Date(entry.updated_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )
      ) : savedLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 px-4 pb-8">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="border border-[var(--border)] rounded-sm overflow-hidden">
              <div className="aspect-[3/4] bg-[var(--border)] animate-pulse" />
              <div className="px-2 py-1.5 border-t border-[var(--border)] space-y-1">
                <div className="h-3 w-20 bg-[var(--border)] rounded animate-pulse" />
                <div className="h-2 w-14 bg-[var(--border)] rounded animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredSaved.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <p className="text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
            {savedEntries?.length === 0
              ? 'No saved forms. Bookmark forms from the feed to see them here.'
              : 'No results.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 px-4 pb-8">
          {filteredSaved.map((entry) => (
            <EntryCard
              key={entry.id}
              entry={entry}
              showAuthor
              isBookmarked
              onToggleBookmark={handleUnbookmark}
              isAuthenticated
            />
          ))}
        </div>
      )}
    </div>
  );
}

function LibrarySkeleton() {
  return (
    <div className="min-h-screen bg-[var(--paper)]">
      <header className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)]">
        <div className="h-5 w-16 bg-[var(--border)] rounded animate-pulse" />
        <div className="h-7 w-20 bg-[var(--border)] rounded animate-pulse" />
      </header>
      <div className="px-4 py-3">
        <div className="h-7 w-48 bg-[var(--border)] rounded animate-pulse" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 px-4">
        {Array.from({ length: 6 }).map((_, i) => (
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
