'use client';

import { useEffect, useState, useMemo } from 'react';
import { createClient } from '@/lib/supabase/client';
import { EntryCard, type EntryCardData } from '@/components/entry-card';
import { useBookmarks } from '@/hooks/use-bookmarks';
import { useLikes } from '@/hooks/use-likes';
import { LIFECYCLE_STAGES, STAGE_LABELS, STAGE_COLORS, type LifecycleStage } from '@/lib/geometry/types';

const CATEGORIES = [
  'Bowls', 'Flat Forms', 'Drinking Vessels', 'Bakeware', 'Storage',
  'Vases', 'Pitchers', 'Planters', 'Brewing', 'Accessories',
  'Pet', 'Fermentation', 'Lighting', 'Decorative', 'Small Forms',
];

export default function FeedPage() {
  const [entries, setEntries] = useState<(EntryCardData & { lifecycle_stage?: string; category?: string; clay_name?: string; tags?: string[] })[]>([]);
  const [loading, setLoading] = useState(true);
  const { isBookmarked, toggleBookmark, isAuthenticated } = useBookmarks();
  const { isLiked, toggleLike } = useLikes();

  const [commentCounts, setCommentCounts] = useState<Map<string, number>>(new Map());
  const [likeCounts, setLikeCounts] = useState<Map<string, number>>(new Map());
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [tagFilter, setTagFilter] = useState<string | null>(null);
  const [studioFilter, setStudioFilter] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const supabase = createClient();

      const { data } = await supabase
        .from('entries')
        .select(`
          id, name, design, composed_svg, fired_photo_path, updated_at, lifecycle_stage,
          profiles!entries_profile_id_fkey ( username, display_name, avatar_path, studio_affiliation )
        `)
        .eq('is_public', true)
        .order('updated_at', { ascending: false })
        .limit(100);

      if (data) {
        setEntries(
          data.map((row) => {
            const profile = row.profiles as unknown as { username: string; display_name: string; avatar_path: string | null; studio_affiliation?: string } | null;
            const design = row.design as Record<string, unknown>;
            const vessel = design.vessel as Record<string, unknown> | undefined;
            const clayBody = design.clayBody as Record<string, unknown> | undefined;

            return {
              id: row.id,
              name: row.name,
              design,
              composed_svg: row.composed_svg,
              fired_photo_path: row.fired_photo_path,
              updated_at: row.updated_at,
              lifecycle_stage: (row as Record<string, unknown>).lifecycle_stage as string | undefined,
              category: vessel?.profileKey as string | undefined,
              clay_name: clayBody?.name as string | undefined,
              tags: (Array.isArray(design.tags) ? design.tags : []) as string[],
              author: profile ? { username: profile.username, display_name: profile.display_name, avatar_path: profile.avatar_path, studio_affiliation: profile.studio_affiliation ?? '' } : undefined,
            };
          }),
        );
      }
      // Fetch comment counts for visible entries
      if (data && data.length > 0) {
        const ids = data.map((r) => r.id);
        const { data: commentRows } = await supabase
          .from('comments')
          .select('entry_id')
          .in('entry_id', ids);

        if (commentRows) {
          const counts = new Map<string, number>();
          for (const row of commentRows) {
            counts.set(row.entry_id, (counts.get(row.entry_id) ?? 0) + 1);
          }
          setCommentCounts(counts);
        }

        const { data: likeRows } = await supabase
          .from('likes')
          .select('entry_id')
          .in('entry_id', ids);

        if (likeRows) {
          const counts = new Map<string, number>();
          for (const row of likeRows) {
            counts.set(row.entry_id, (counts.get(row.entry_id) ?? 0) + 1);
          }
          setLikeCounts(counts);
        }
      }

      setLoading(false);
    }
    load();
  }, []);

  const filtered = useMemo(() => {
    let result = entries;

    if (search) {
      const q = search.toLowerCase();
      result = result.filter(e =>
        e.name.toLowerCase().includes(q) ||
        e.clay_name?.toLowerCase().includes(q) ||
        e.author?.display_name?.toLowerCase().includes(q) ||
        e.author?.username?.toLowerCase().includes(q) ||
        e.tags?.some(t => t.toLowerCase().includes(q))
      );
    }

    if (stageFilter) {
      result = result.filter(e => e.lifecycle_stage === stageFilter);
    }

    if (categoryFilter) {
      result = result.filter(e => {
        const key = e.category ?? '';
        return key.toLowerCase().includes(categoryFilter.toLowerCase());
      });
    }

    if (tagFilter) {
      result = result.filter(e => e.tags?.includes(tagFilter));
    }

    if (studioFilter) {
      result = result.filter(e =>
        e.author?.studio_affiliation?.toLowerCase() === studioFilter.toLowerCase()
      );
    }

    return result;
  }, [entries, search, stageFilter, categoryFilter, tagFilter, studioFilter]);

  const activeStages = useMemo(() => {
    const stages = new Set(entries.map(e => e.lifecycle_stage).filter(Boolean));
    return LIFECYCLE_STAGES.filter(s => stages.has(s));
  }, [entries]);

  const activeStudios = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of entries) {
      const studio = e.author?.studio_affiliation;
      if (studio) {
        counts.set(studio, (counts.get(studio) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .filter(([, count]) => count >= 2)
      .sort((a, b) => b[1] - a[1])
      .map(([studio]) => studio);
  }, [entries]);

  const popularTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of entries) {
      for (const tag of e.tags ?? []) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([tag]) => tag);
  }, [entries]);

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
      <header className="px-4 py-3 border-b border-[var(--border)] space-y-3">
        <div className="flex items-center justify-between">
          <h1 className="font-[family-name:var(--font-fraunces)] text-base text-[var(--text)]">
            Feed
          </h1>
          <span className="text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
            {filtered.length} form{filtered.length !== 1 ? 's' : ''}
          </span>
        </div>

        {/* Search */}
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search forms, artists, clay bodies..."
          className="w-full px-3 py-1.5 text-xs font-[family-name:var(--font-ibm-plex-mono)] border border-[var(--border)] rounded-sm bg-[var(--surface)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
        />

        {/* Filters */}
        <div className="flex flex-wrap gap-1.5">
          {/* Stage filters */}
          {activeStages.length > 1 && activeStages.map(stage => (
            <button
              key={stage}
              onClick={() => setStageFilter(stageFilter === stage ? null : stage)}
              className={`text-[11px] px-1.5 py-0.5 rounded-sm font-[family-name:var(--font-ibm-plex-mono)] border transition-colors cursor-pointer ${
                stageFilter === stage
                  ? 'text-white border-transparent'
                  : 'text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--ink-light)]'
              }`}
              style={stageFilter === stage ? { backgroundColor: STAGE_COLORS[stage] } : undefined}
            >
              {STAGE_LABELS[stage]}
            </button>
          ))}

          {/* Category filters */}
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(categoryFilter === cat ? null : cat)}
              className={`text-[11px] px-1.5 py-0.5 rounded-sm font-[family-name:var(--font-ibm-plex-mono)] border transition-colors cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-[var(--ink)] text-[var(--paper)] border-[var(--ink)]'
                  : 'text-[var(--text-muted)] border-[var(--border)] hover:border-[var(--ink-light)]'
              }`}
            >
              {cat}
            </button>
          ))}

          {/* Studio filters */}
          {activeStudios.length > 0 && activeStudios.map(studio => (
            <button
              key={studio}
              onClick={() => setStudioFilter(studioFilter === studio ? null : studio)}
              className={`text-[11px] px-1.5 py-0.5 rounded-sm font-[family-name:var(--font-ibm-plex-mono)] border transition-colors cursor-pointer ${
                studioFilter === studio
                  ? 'bg-[var(--ink)] text-[var(--paper)] border-[var(--ink)]'
                  : 'text-[var(--text-muted)] border-[var(--border)] hover:border-[var(--ink-light)]'
              }`}
            >
              {studio}
            </button>
          ))}

          {/* Tag filters */}
          {popularTags.length > 0 && popularTags.map(tag => (
            <button
              key={tag}
              onClick={() => setTagFilter(tagFilter === tag ? null : tag)}
              className={`text-[11px] px-1.5 py-0.5 rounded-sm font-[family-name:var(--font-ibm-plex-mono)] border transition-colors cursor-pointer ${
                tagFilter === tag
                  ? 'bg-[var(--ink)] text-[var(--paper)] border-[var(--ink)]'
                  : 'text-[var(--text-muted)] border-[var(--border)] hover:border-[var(--ink-light)]'
              }`}
            >
              {tag}
            </button>
          ))}

          {(stageFilter || categoryFilter || tagFilter || studioFilter || search) && (
            <button
              onClick={() => { setSearch(''); setStageFilter(null); setCategoryFilter(null); setTagFilter(null); setStudioFilter(null); }}
              className="text-[11px] px-1.5 py-0.5 rounded-sm font-[family-name:var(--font-ibm-plex-mono)] text-[var(--accent)] cursor-pointer underline"
            >
              Clear filters
            </button>
          )}
        </div>
      </header>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20">
          <p className="text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
            {entries.length === 0 ? 'No public forms yet.' : 'No forms match your filters.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 px-4 py-4 pb-8">
          {filtered.map((entry) => (
            <EntryCard
              key={entry.id}
              entry={entry}
              showAuthor
              isBookmarked={isBookmarked(entry.id)}
              onToggleBookmark={toggleBookmark}
              isAuthenticated={isAuthenticated}
              commentCount={commentCounts.get(entry.id)}
              likeCount={likeCounts.get(entry.id)}
              isLiked={isLiked(entry.id)}
              onToggleLike={toggleLike}
            />
          ))}
        </div>
      )}
    </div>
  );
}
