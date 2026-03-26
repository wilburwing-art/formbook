'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { track } from '@vercel/analytics';
import { createClient } from '@/lib/supabase/client';
import { getPublicUrl } from '@/lib/supabase/storage';

interface EntryData {
  id: string;
  user_id: string;
  name: string;
  design: Record<string, unknown>;
  composed_svg: string | null;
  updated_at: string;
  created_at: string;
  inspiration_url: string | null;
  fired_photo_path: string | null;
  fired_photos: string[] | null;
  author: { username: string; display_name: string } | null;
}

export default function EntryClient({ id }: { id: string }) {
  const router = useRouter();

  const [entry, setEntry] = useState<EntryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function load() {
      const supabase = createClient();

      const { data: { user } } = await supabase.auth.getUser();

      if (user) {
        setIsAuthenticated(true);
      }

      const { data, error } = await supabase
        .from('entries')
        .select(`
          id, user_id, name, design, composed_svg, updated_at, created_at,
          inspiration_url, fired_photo_path, fired_photos,
          profiles!entries_profile_id_fkey ( username, display_name )
        `)
        .eq('id', id)
        .eq('is_public', true)
        .single();

      if (error || !data) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      if (user && data.user_id === user.id) {
        setIsOwner(true);
      }

      // Check bookmark status
      if (user) {
        const { data: bm } = await supabase
          .from('bookmarks')
          .select('id')
          .eq('user_id', user.id)
          .eq('entry_id', id)
          .maybeSingle();
        setBookmarked(!!bm);
      }

      const profile = data.profiles as unknown as { username: string; display_name: string } | null;
      setEntry({
        id: data.id,
        user_id: data.user_id,
        name: data.name,
        design: data.design as Record<string, unknown>,
        composed_svg: data.composed_svg,
        updated_at: data.updated_at,
        created_at: data.created_at,
        inspiration_url: data.inspiration_url,
        fired_photo_path: data.fired_photo_path,
        fired_photos: (data as Record<string, unknown>).fired_photos as string[] | null,
        author: profile ?? null,
      });
      setLoading(false);
    }
    load();
  }, [id]);

  async function handleToggleBookmark() {
    if (!isAuthenticated) {
      router.push(`/auth?returnTo=${encodeURIComponent(`/entry/${id}`)}`);
      return;
    }

    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const wasBookmarked = bookmarked;
    setBookmarked(!wasBookmarked);

    if (wasBookmarked) {
      const { error } = await supabase
        .from('bookmarks')
        .delete()
        .eq('user_id', user.id)
        .eq('entry_id', id);
      if (error) setBookmarked(true);
    } else {
      const { error } = await supabase
        .from('bookmarks')
        .insert({ user_id: user.id, entry_id: id });
      if (error) setBookmarked(false);
      else track('entry_bookmarked', { entry_id: id });
    }
  }

  function handleShareLink() {
    const url = `${window.location.origin}/entry/${id}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      track('entry_shared', { entry_id: id });
      setTimeout(() => setCopied(false), 1500);
    });
  }

  async function handleDownloadRib() {
    if (!entry) return;

    try {
      const { generateRibSVG } = await import('@/lib/export/rib-tool');
      const { composeAssembly } = await import('@/lib/geometry/assembly');
      const { deserialize } = await import('@/lib/utils/design-serializer');

      const fullDesign = deserialize(JSON.stringify(entry.design));
      const assembly = composeAssembly(fullDesign);
      const primary = assembly.profiles[0];
      if (!primary) return;

      const bowl = {
        footH: fullDesign.foot.heightMm,
        floorT: fullDesign.vessel.floorThicknessMm,
        inner: primary.innerWall,
        outer: primary.outerWall,
        footOuter: fullDesign.foot.diameterMm / 2,
        rim: fullDesign.vessel.rimDiameterMm,
      };

      const svgString = generateRibSVG(
        [bowl],
        { name: fullDesign.meta.name, wallThickness: fullDesign.vessel.wallThicknessMm },
        50.8,
      );
      const blob = new Blob([svgString], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${entry.name || 'rib'}-rib.svg`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // Assembly failed — no useful rib to export
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--paper)]">
        <header className="px-4 py-3 border-b border-[var(--border)]" data-print-hide>
          <div className="h-4 w-20 bg-[var(--border)] rounded animate-pulse" />
        </header>
        <div className="max-w-6xl mx-auto px-4 py-6 flex flex-col md:flex-row gap-6">
          <div className="flex-1 aspect-[3/4] bg-[var(--border)] rounded animate-pulse" />
          <div className="w-full md:w-72 space-y-4">
            <div className="h-6 w-40 bg-[var(--border)] rounded animate-pulse" />
            <div className="h-4 w-28 bg-[var(--border)] rounded animate-pulse" />
            <div className="h-16 w-full bg-[var(--border)] rounded animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !entry) {
    return (
      <div className="min-h-screen bg-[var(--paper)] flex items-center justify-center">
        <p className="text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
          Entry not found.
        </p>
      </div>
    );
  }

  const design = entry.design as {
    vessel?: { rimDiameterMm?: number };
    clayBody?: { name?: string; shrinkage?: number };
    firingNotes?: string;
  };

  const clayBody = design.clayBody;
  const firingNotes = design.firingNotes;

  // Build photo URLs — prefer fired_photos array, fall back to single fired_photo_path
  const photoUrls: string[] = [];
  if (entry.fired_photos && entry.fired_photos.length > 0) {
    for (const path of entry.fired_photos) {
      photoUrls.push(getPublicUrl(path));
    }
  } else if (entry.fired_photo_path) {
    photoUrls.push(getPublicUrl(entry.fired_photo_path));
  }

  return (
    <div className="min-h-screen bg-[var(--paper)]">
      <header
        className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between"
        data-print-hide
      >
        <button
          onClick={() => router.back()}
          className="text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
        >
          &larr; Back
        </button>
        <div className="flex items-center gap-2 text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
          {entry.author && (
            <Link
              href={`/profile/${entry.author.username}`}
              className="text-[var(--accent)] hover:underline"
            >
              {entry.author.display_name || entry.author.username}
            </Link>
          )}
          <span>{new Date(entry.created_at).toLocaleDateString()}</span>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6 flex flex-col md:flex-row gap-6">
        {/* Composed SVG — main content */}
        <div className="flex-1 min-w-0">
          {entry.composed_svg ? (
            <div
              className="w-full bg-[var(--paper-warm)] border border-[var(--border)] rounded-sm p-4 [&_svg]:w-full [&_svg]:h-auto"
              dangerouslySetInnerHTML={{ __html: entry.composed_svg }}
            />
          ) : (
            <div className="w-full aspect-[3/4] bg-[var(--paper-warm)] border border-dashed border-[var(--ink-faint)] flex items-center justify-center rounded-sm">
              <span className="text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--ink-faint)]">
                {entry.name}
              </span>
            </div>
          )}
        </div>

        {/* Metadata sidebar */}
        <aside className="w-full md:w-80 flex-shrink-0 space-y-5" data-print-hide>
          <h1 className="font-[family-name:var(--font-fraunces)] text-xl text-[var(--text)]">
            {entry.name}
          </h1>

          {clayBody?.name && (
            <div>
              <span className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-muted)]">
                Clay body
              </span>
              <p className="text-sm font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text)]">
                {clayBody.name}
                {clayBody.shrinkage != null && (
                  <span className="text-[var(--text-muted)] ml-1">
                    ({(clayBody.shrinkage * 100).toFixed(0)}% shrinkage)
                  </span>
                )}
              </p>
            </div>
          )}

          {firingNotes && (
            <div>
              <span className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-muted)]">
                Firing notes
              </span>
              <p className="text-sm font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] whitespace-pre-wrap">
                {firingNotes}
              </p>
            </div>
          )}

          {entry.inspiration_url && (
            <div>
              <span className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-muted)]">
                Inspiration
              </span>
              <a
                href={entry.inspiration_url}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-sm font-[family-name:var(--font-ibm-plex-mono)] text-[var(--accent)] hover:underline truncate"
              >
                {entry.inspiration_url.replace(/^https?:\/\//, '').slice(0, 40)}
                {entry.inspiration_url.replace(/^https?:\/\//, '').length > 40 ? '...' : ''}
              </a>
            </div>
          )}

          {photoUrls.length > 0 && (
            <div>
              <span className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-muted)]">
                Fired result{photoUrls.length > 1 ? 's' : ''}
              </span>
              {photoUrls.length === 1 ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={photoUrls[0]}
                  alt="Fired result"
                  className="mt-1 w-full max-h-64 object-cover rounded-sm border border-[var(--border)]"
                />
              ) : (
                <div className="mt-1 flex gap-2 overflow-x-auto scrollbar-hide pb-1">
                  {photoUrls.map((url, i) => (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      key={i}
                      src={url}
                      alt={`Fired result ${i + 1}`}
                      className="shrink-0 w-40 h-40 object-cover rounded-sm border border-[var(--border)]"
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)] space-y-0.5">
            <p>Created {new Date(entry.created_at).toLocaleDateString()}</p>
            {entry.updated_at !== entry.created_at && (
              <p>Updated {new Date(entry.updated_at).toLocaleDateString()}</p>
            )}
          </div>

          <div className="flex flex-col gap-2 pt-2 border-t border-[var(--border)]">
            {isOwner && (
              <Link
                href={`/design?id=${entry.id}`}
                className="w-full px-3 py-2 text-sm font-[family-name:var(--font-ibm-plex-mono)] text-[var(--paper)] bg-[var(--ink)] border border-[var(--ink)] rounded-sm hover:opacity-90 text-center"
              >
                Edit
              </Link>
            )}
            <button
              onClick={handleToggleBookmark}
              className="w-full px-3 py-2 text-sm font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text)] bg-[var(--surface)] border border-[var(--border)] rounded-sm hover:border-[var(--accent)] cursor-pointer"
            >
              {bookmarked ? 'Saved' : 'Save'}
            </button>
            <button
              onClick={handleShareLink}
              className="w-full px-3 py-2 text-sm font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text)] bg-[var(--surface)] border border-[var(--border)] rounded-sm hover:border-[var(--accent)] cursor-pointer"
            >
              {copied ? 'Copied' : 'Share Link'}
            </button>
            <button
              onClick={handleDownloadRib}
              className="w-full px-3 py-2 text-sm font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text)] bg-[var(--surface)] border border-[var(--border)] rounded-sm hover:border-[var(--accent)] cursor-pointer"
            >
              Download Rib
            </button>
            <Link
              href={`/design?template=${entry.id}`}
              className="w-full px-3 py-2 text-sm font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text)] bg-[var(--surface)] border border-[var(--border)] rounded-sm hover:border-[var(--accent)] text-center"
            >
              Use as Template
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
