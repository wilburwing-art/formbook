'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { track } from '@vercel/analytics';
import { createClient } from '@/lib/supabase/client';
import { getPublicUrl } from '@/lib/supabase/storage';
import { Avatar } from '@/components/avatar';
import { useFollow } from '@/hooks/use-follow';
import { CommentsSection } from '@/components/comments-section';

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
  forked_from: string | null;
  author: { username: string; display_name: string; avatar_path: string | null } | null;
}

export default function EntryClient({ id }: { id: string }) {
  const router = useRouter();

  const [entry, setEntry] = useState<EntryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [copied, setCopied] = useState(false);
  const [parentEntry, setParentEntry] = useState<{ id: string; name: string } | null>(null);
  const [showInquiry, setShowInquiry] = useState(false);
  const [inquiryMessage, setInquiryMessage] = useState('');
  const [inquirySending, setInquirySending] = useState(false);
  const [inquirySent, setInquirySent] = useState(false);
  const [ribPreset, setRibPreset] = useState('laser-delrin');
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const { isFollowing, toggleFollow, isAuthenticated: followAuthed } = useFollow(entry?.user_id ?? null);

  useEffect(() => {
    async function load() {
      const supabase = createClient();

      const { data: { user } } = await supabase.auth.getUser();

      if (user) {
        setIsAuthenticated(true);
        setCurrentUserId(user.id);
      }

      const { data, error } = await supabase
        .from('entries')
        .select(`
          id, user_id, name, design, composed_svg, updated_at, created_at,
          inspiration_url, fired_photo_path, fired_photos, forked_from,
          profiles!entries_profile_id_fkey ( username, display_name, avatar_path )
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

      // Check bookmark + like status
      if (user) {
        const { data: bm } = await supabase
          .from('bookmarks')
          .select('id')
          .eq('user_id', user.id)
          .eq('entry_id', id)
          .maybeSingle();
        setBookmarked(!!bm);

        const { data: lk } = await supabase
          .from('likes')
          .select('id')
          .eq('user_id', user.id)
          .eq('entry_id', id)
          .maybeSingle();
        setLiked(!!lk);
      }

      // Fetch like count
      const { data: likesData } = await supabase
        .from('likes')
        .select('id')
        .eq('entry_id', id);
      setLikeCount(likesData?.length ?? 0);

      const profile = data.profiles as unknown as { username: string; display_name: string; avatar_path: string | null } | null;
      const forkedFrom = (data as Record<string, unknown>).forked_from as string | null;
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
        forked_from: forkedFrom,
        author: profile ?? null,
      });

      // Fetch parent entry name if forked
      if (forkedFrom) {
        const { data: parent } = await supabase
          .from('entries')
          .select('id, name')
          .eq('id', forkedFrom)
          .maybeSingle();
        if (parent) {
          setParentEntry({ id: parent.id, name: parent.name });
        }
      }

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
      if (error) {
        setBookmarked(false);
      } else {
        track('entry_bookmarked', { entry_id: id });
        if (entry && user.id !== entry.user_id) {
          supabase.from('notifications').insert({
            user_id: entry.user_id,
            type: 'bookmark',
            actor_id: user.id,
            entry_id: id,
          }).then(() => {});
        }
      }
    }
  }

  async function handleToggleLike() {
    if (!isAuthenticated || !entry) {
      router.push(`/auth?returnTo=${encodeURIComponent(`/entry/${id}`)}`);
      return;
    }

    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const wasLiked = liked;
    setLiked(!wasLiked);
    setLikeCount((c) => c + (wasLiked ? -1 : 1));

    if (wasLiked) {
      const { error } = await supabase.from('likes').delete().eq('user_id', user.id).eq('entry_id', id);
      if (error) { setLiked(true); setLikeCount((c) => c + 1); }
    } else {
      const { error } = await supabase.from('likes').insert({ user_id: user.id, entry_id: id });
      if (error) {
        setLiked(false);
        setLikeCount((c) => c - 1);
      } else if (user.id !== entry.user_id) {
        // In-app notification
        supabase.from('notifications').insert({
          user_id: entry.user_id,
          type: 'like',
          actor_id: user.id,
          entry_id: id,
        }).then(() => {});
        // Email notification
        fetch('/api/notifications', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'like',
            payload: { entry_id: id, entry_name: entry.name, entry_owner_id: entry.user_id, liker_name: entry.author?.display_name ?? 'Someone' },
          }),
        }).catch(() => {});
      }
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

  async function handleSendInquiry() {
    if (!entry || !inquiryMessage.trim()) return;
    setInquirySending(true);

    try {
      const res = await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'inquiry',
          payload: {
            entry_id: entry.id,
            entry_name: entry.name,
            entry_owner_id: entry.user_id,
            message: inquiryMessage.trim(),
            sender_name: isAuthenticated ? 'A Formbook user' : 'Someone',
          },
        }),
      });

      if (res.ok) {
        setInquirySent(true);
        setInquiryMessage('');
        track('entry_inquiry', { entry_id: id });
      }
    } catch {
      // Best effort
    } finally {
      setInquirySending(false);
    }
  }

  async function handleDownloadRib(presetId: string) {
    if (!entry) return;

    try {
      const { generateRibSVG, generateFabricationGuide, getFabricationPreset } = await import('@/lib/export/rib-tool');
      const { composeAssembly } = await import('@/lib/geometry/assembly');
      const { deserialize } = await import('@/lib/utils/design-serializer');

      const preset = getFabricationPreset(presetId);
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

      const params = { name: fullDesign.meta.name, wallThickness: fullDesign.vessel.wallThicknessMm };
      const ribGap = 50.8;

      const svgString = generateRibSVG([bowl], params, ribGap, preset.spec, { laser: true });
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml' });
      const svgUrl = URL.createObjectURL(svgBlob);
      const a = document.createElement('a');
      a.href = svgUrl;
      a.download = `${entry.name || 'rib'}-rib.svg`;
      a.click();
      URL.revokeObjectURL(svgUrl);

      const guideText = generateFabricationGuide(preset, params, ribGap);
      const guideBlob = new Blob([guideText], { type: 'text/plain' });
      setTimeout(() => {
        const guideUrl = URL.createObjectURL(guideBlob);
        const b = document.createElement('a');
        b.href = guideUrl;
        b.download = `${entry.name || 'rib'}-fabrication-guide.txt`;
        b.click();
        URL.revokeObjectURL(guideUrl);
      }, 150);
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
    vessel?: { rimDiameterMm?: number; heightMm?: number };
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
          className="text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] hover:text-[var(--text)] underline cursor-pointer"
        >
          &larr; Back
        </button>
        <div className="flex items-center gap-2 text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
          {entry.author && (
            <span className="flex items-center gap-2">
              <Link
                href={`/profile/${entry.author.username}`}
                className="flex items-center gap-1.5 text-[var(--accent)] underline"
              >
                <Avatar avatarPath={entry.author.avatar_path} displayName={entry.author.display_name || entry.author.username} size="sm" />
                {entry.author.display_name || entry.author.username}
              </Link>
              {!isOwner && followAuthed && (
                <button
                  onClick={toggleFollow}
                  className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--accent)] hover:underline cursor-pointer"
                >
                  {isFollowing ? 'Following' : 'Follow'}
                </button>
              )}
            </span>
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

          {parentEntry && (
            <div>
              <span className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
                Forked from{' '}
                <Link
                  href={`/entry/${parentEntry.id}`}
                  className="text-[var(--accent)] underline"
                >
                  {parentEntry.name}
                </Link>
              </span>
            </div>
          )}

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
                className="block text-sm font-[family-name:var(--font-ibm-plex-mono)] text-[var(--accent)] underline truncate"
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
              onClick={handleToggleLike}
              className={`w-full px-3 py-2 text-sm font-[family-name:var(--font-ibm-plex-mono)] border rounded-sm cursor-pointer transition-colors ${
                liked
                  ? 'text-[var(--paper)] bg-[var(--accent)] border-[var(--accent)]'
                  : 'text-[var(--text)] bg-[var(--surface)] border-[var(--border)] hover:border-[var(--accent)]'
              }`}
            >
              {liked ? 'Liked' : 'Like'}{likeCount > 0 ? ` (${likeCount})` : ''}
            </button>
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
            {(design.vessel?.heightMm ?? 0) >= 25.4 && (
              <div className="w-full flex gap-1">
                <select
                  value={ribPreset}
                  onChange={(e) => setRibPreset(e.target.value)}
                  className="flex-1 px-2 py-2 text-sm font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text)] bg-[var(--surface)] border border-[var(--border)] rounded-sm outline-none cursor-pointer"
                >
                  <option value="laser-delrin">Laser — Delrin</option>
                  <option value="laser-acrylic">Laser — Acrylic</option>
                  <option value="cnc-delrin">CNC — Delrin</option>
                  <option value="cnc-acrylic">CNC — Acrylic</option>
                </select>
                <button
                  onClick={() => handleDownloadRib(ribPreset)}
                  className="px-3 py-2 text-sm font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text)] bg-[var(--surface)] border border-[var(--border)] rounded-sm hover:border-[var(--accent)] cursor-pointer whitespace-nowrap"
                >
                  Rib
                </button>
              </div>
            )}
            <Link
              href={`/design?template=${entry.id}`}
              className="w-full px-3 py-2 text-sm font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text)] bg-[var(--surface)] border border-[var(--border)] rounded-sm hover:border-[var(--accent)] text-center"
            >
              Use as Template
            </Link>

            {/* Inquiry button — only show on entries by other users */}
            {!isOwner && (
              <>
                {!showInquiry && !inquirySent && (
                  <button
                    onClick={() => setShowInquiry(true)}
                    className="w-full px-3 py-2 text-sm font-[family-name:var(--font-ibm-plex-mono)] text-[var(--accent)] bg-[var(--surface)] border border-[var(--accent)] rounded-sm hover:bg-[var(--accent)] hover:text-[var(--paper)] transition-colors cursor-pointer"
                  >
                    Inquire about this piece
                  </button>
                )}

                {showInquiry && !inquirySent && (
                  <div className="flex flex-col gap-2 p-3 border border-[var(--accent)] rounded-sm bg-[var(--surface)]">
                    <span className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]">
                      Send a message to the artist about this piece
                    </span>
                    <textarea
                      value={inquiryMessage}
                      onChange={(e) => setInquiryMessage(e.target.value)}
                      placeholder="I'm interested in commissioning a piece like this..."
                      rows={3}
                      className="w-full px-2 py-1.5 text-xs font-[family-name:var(--font-ibm-plex-mono)] border border-[var(--border)] rounded-sm bg-[var(--paper)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)] resize-none"
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={handleSendInquiry}
                        disabled={inquirySending || !inquiryMessage.trim()}
                        className="flex-1 px-3 py-1.5 text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--paper)] bg-[var(--accent)] rounded-sm hover:opacity-90 cursor-pointer disabled:opacity-50"
                      >
                        {inquirySending ? 'Sending...' : 'Send'}
                      </button>
                      <button
                        onClick={() => { setShowInquiry(false); setInquiryMessage(''); }}
                        className="px-3 py-1.5 text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] hover:text-[var(--text)] underline cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {inquirySent && (
                  <div className="px-3 py-2 text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--accent)] border border-[var(--accent)] rounded-sm text-center">
                    Inquiry sent to the artist
                  </div>
                )}
              </>
            )}
          </div>
        </aside>
      </div>

      {/* Comments */}
      <div className="max-w-3xl mx-auto px-4 pb-8">
        <CommentsSection
          entryId={id}
          entryOwnerId={entry.user_id}
          entryName={entry.name}
          isAuthenticated={isAuthenticated}
          currentUserId={currentUserId}
          isOwner={isOwner}
        />
      </div>
    </div>
  );
}
