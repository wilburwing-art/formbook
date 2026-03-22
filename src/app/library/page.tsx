'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';

interface LibraryEntry {
  id: string;
  name: string;
  design: Record<string, unknown>;
  composed_svg: string | null;
  updated_at: string;
}

export default function LibraryPage() {
  const router = useRouter();
  const [entries, setEntries] = useState<LibraryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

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
        .select('id, name, design, composed_svg, updated_at')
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

  const filtered = entries.filter((e) => {
    if (!search) return true;
    const q = search.toLowerCase();
    const clayName = (e.design as { clayBody?: { name?: string } })?.clayBody?.name ?? '';
    return e.name.toLowerCase().includes(q) || clayName.toLowerCase().includes(q);
  });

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

      <div className="px-4 py-3">
        <input
          type="text"
          placeholder="Search forms..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-xs px-2 py-1 text-xs font-[family-name:var(--font-ibm-plex-mono)] border border-[var(--border)] rounded-sm bg-[var(--surface)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
        />
      </div>

      {loadError && (
        <div className="mx-4 mb-3 px-3 py-2 text-xs font-[family-name:var(--font-ibm-plex-mono)] text-red-600 dark:text-red-400 border border-red-300 dark:border-red-800 rounded-sm flex items-center justify-between">
          <span>Failed to load entries: {loadError}</span>
          <button
            onClick={() => setLoadError(null)}
            className="ml-2 text-[10px] underline cursor-pointer"
          >
            dismiss
          </button>
        </div>
      )}

      {filtered.length === 0 ? (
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
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 px-4 pb-8">
          {filtered.map((entry) => (
            <button
              key={entry.id}
              onClick={() => router.push(`/design?id=${entry.id}`)}
              className="flex flex-col border border-[var(--border)] rounded-sm overflow-hidden cursor-pointer hover:border-[var(--accent)] transition-colors text-left"
            >
              <div className="aspect-[3/4] bg-[var(--paper-warm)] flex items-center justify-center p-2">
                {entry.composed_svg ? (
                  <div
                    className="w-full h-full"
                    dangerouslySetInnerHTML={{ __html: entry.composed_svg }}
                  />
                ) : (
                  <div className="w-full h-full border border-dashed border-[var(--ink-faint)] flex items-center justify-center">
                    <span className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--ink-faint)]">
                      {entry.name}
                    </span>
                  </div>
                )}
              </div>
              <div className="px-2 py-1.5 border-t border-[var(--border)]">
                <p className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text)] truncate">
                  {entry.name}
                </p>
                <p className="text-[8px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
                  {new Date(entry.updated_at).toLocaleDateString()}
                </p>
              </div>
            </button>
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
