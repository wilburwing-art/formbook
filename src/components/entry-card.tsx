'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { getPublicUrl } from '@/lib/supabase/storage';
import { STAGE_LABELS, STAGE_COLORS, type LifecycleStage } from '@/lib/geometry/types';
import { Avatar } from '@/components/avatar';

export interface EntryCardData {
  id: string;
  name: string;
  composed_svg: string | null;
  fired_photo_path: string | null;
  updated_at: string;
  design: Record<string, unknown>;
  lifecycle_stage?: string;
  author?: { username: string; display_name: string; avatar_path?: string | null; studio_affiliation?: string };
}

interface EntryCardProps {
  entry: EntryCardData;
  showAuthor?: boolean;
  isBookmarked?: boolean;
  onToggleBookmark?: (id: string) => void;
  isAuthenticated?: boolean;
  commentCount?: number;
  likeCount?: number;
  isLiked?: boolean;
  onToggleLike?: (id: string) => void;
}

/**
 * Crop the full composed-page SVG to show only the isometric plate.
 * The isometric plate sits at ~(32, 61) with size ~(299, 320) in the 595×842 viewBox.
 * Remove explicit width/height so the SVG scales to its container.
 */
function cropToIsometric(composedSvg: string): string {
  return composedSvg
    .replace(/viewBox="0 0 595 842"/, 'viewBox="26 56 310 330"')
    .replace(/\s+width="595"/, '')
    .replace(/\s+height="842"/, '');
}

export function EntryCard({
  entry,
  showAuthor = false,
  isBookmarked = false,
  onToggleBookmark,
  isAuthenticated = false,
  commentCount,
  likeCount,
  isLiked = false,
  onToggleLike,
}: EntryCardProps) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);

  const firedPhotoUrl = entry.fired_photo_path
    ? getPublicUrl(entry.fired_photo_path)
    : null;

  // Extract adaptive metadata from design blob
  const meta = useMemo(() => {
    const d = entry.design;
    const clayBody = d?.clayBody as Record<string, unknown> | undefined;
    const glazes = d?.glazes as Array<Record<string, unknown>> | undefined;
    const vessel = d?.vessel as Record<string, unknown> | undefined;
    const schedule = d?.firingSchedule as Record<string, unknown> | undefined;
    const tags = d?.tags as string[] | undefined;

    const parts: string[] = [];
    if (clayBody?.name) parts.push(clayBody.name as string);
    if (glazes?.[0]?.name) parts.push(glazes[0].name as string);
    const cone = (clayBody?.cone ?? glazes?.[0]?.cone) as string | undefined;
    if (cone) parts.push(`cone ${cone}`);
    const h = vessel?.heightMm as number | undefined;
    const w = vessel?.rimDiameterMm as number | undefined;
    if (h && w) parts.push(`${Math.round(h)} × ${Math.round(w)} mm`);
    if (schedule?.name) parts.push(schedule.name as string);

    return { parts, tags: tags ?? [] };
  }, [entry.design]);

  function handleBookmark(e: React.MouseEvent) {
    e.stopPropagation();
    if (!isAuthenticated) {
      router.push(`/auth?returnTo=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    onToggleBookmark?.(entry.id);
  }

  function handleLike(e: React.MouseEvent) {
    e.stopPropagation();
    if (!isAuthenticated) {
      router.push(`/auth?returnTo=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    onToggleLike?.(entry.id);
  }

  function handleShare(e: React.MouseEvent) {
    e.stopPropagation();
    const url = `${window.location.origin}/entry/${entry.id}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }

  return (
    <div className="flex flex-col border border-[var(--border)] rounded-sm overflow-hidden hover:border-[var(--accent)] transition-colors">
      <button
        onClick={() => router.push(`/entry/${entry.id}`)}
        className="flex flex-col cursor-pointer text-left"
      >
        <div className="aspect-[3/4] bg-[var(--paper-warm)] flex items-center justify-center overflow-hidden">
          {firedPhotoUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={firedPhotoUrl}
              alt={entry.name}
              className="w-full h-full object-cover"
            />
          ) : entry.composed_svg ? (
            <div
              className="w-full h-full p-1"
              dangerouslySetInnerHTML={{ __html: cropToIsometric(entry.composed_svg) }}
            />
          ) : (
            <div className="w-full h-full border border-dashed border-[var(--ink-faint)] flex items-center justify-center">
              <span className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--ink-faint)]">
                {entry.name}
              </span>
            </div>
          )}
        </div>
      </button>
      <div className="px-2 py-1.5 border-t border-[var(--border)]">
        <div className="flex items-center gap-1.5">
          <p className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text)] truncate flex-1">
            {entry.name}
          </p>
          {entry.lifecycle_stage && entry.lifecycle_stage !== 'throwing' && (
            <span
              className="shrink-0 text-[7px] px-1 py-0.5 rounded-sm text-white font-[family-name:var(--font-ibm-plex-mono)]"
              style={{ backgroundColor: STAGE_COLORS[entry.lifecycle_stage as LifecycleStage] ?? '#a8a29e' }}
            >
              {STAGE_LABELS[entry.lifecycle_stage as LifecycleStage] ?? entry.lifecycle_stage}
            </span>
          )}
        </div>
        {/* Adaptive metadata strip */}
        {(meta.parts.length > 0 || meta.tags.length > 0) && (
          <div className="flex flex-wrap items-center gap-x-1 gap-y-0.5">
            {meta.parts.length > 0 && (
              <span className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)] truncate">
                {meta.parts.join(' · ')}
              </span>
            )}
            {meta.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="text-[9px] px-1 py-px rounded-sm bg-[var(--border)] text-[var(--text-secondary)] font-[family-name:var(--font-ibm-plex-mono)]"
              >
                {tag}
              </span>
            ))}
            {meta.tags.length > 3 && (
              <span className="text-[9px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
                +{meta.tags.length - 3}
              </span>
            )}
          </div>
        )}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {showAuthor && entry.author && (
              <button
                onClick={() => router.push(`/profile/${entry.author!.username}`)}
                className="flex items-center gap-1 text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--accent)] underline cursor-pointer"
              >
                <Avatar avatarPath={entry.author.avatar_path ?? null} displayName={entry.author.display_name || entry.author.username} size="sm" />
                {entry.author.display_name || entry.author.username}
              </button>
            )}
            <p className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
              {new Date(entry.updated_at).toLocaleDateString()}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {onToggleLike && (
              <button
                onClick={handleLike}
                className="flex items-center gap-0.5 text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                aria-label={isLiked ? 'Unlike' : 'Like'}
              >
                {isLiked ? (
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" stroke="currentColor" strokeWidth="0.5">
                    <path d="M6 10.5l-.9-.8C2.4 7.4 1 6.1 1 4.5 1 3.1 2.1 2 3.5 2c.8 0 1.6.4 2.1 1h.8C6.9 2.4 7.7 2 8.5 2 9.9 2 11 3.1 11 4.5c0 1.6-1.4 2.9-4.1 5.2l-.9.8z" />
                  </svg>
                ) : (
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1">
                    <path d="M6 10.5l-.9-.8C2.4 7.4 1 6.1 1 4.5 1 3.1 2.1 2 3.5 2c.8 0 1.6.4 2.1 1h.8C6.9 2.4 7.7 2 8.5 2 9.9 2 11 3.1 11 4.5c0 1.6-1.4 2.9-4.1 5.2l-.9.8z" />
                  </svg>
                )}
                {likeCount != null && likeCount > 0 && (
                  <span className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)]">{likeCount}</span>
                )}
              </button>
            )}
            {commentCount != null && commentCount > 0 && (
              <span className="flex items-center gap-0.5 text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M1 3a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5l-2 2V8H2a1 1 0 0 1-1-1V3z" />
                </svg>
                {commentCount}
              </span>
            )}
            {onToggleBookmark && (
              <button
                onClick={handleBookmark}
                className="text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark'}
              >
                {isBookmarked ? (
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" stroke="currentColor" strokeWidth="0.5">
                    <path d="M2.5 1.5h7a.5.5 0 0 1 .5.5v8.5a.5.5 0 0 1-.8.4L6 8.5 2.8 10.9a.5.5 0 0 1-.8-.4V2a.5.5 0 0 1 .5-.5z" />
                  </svg>
                ) : (
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1">
                    <path d="M2.5 1.5h7a.5.5 0 0 1 .5.5v8.5a.5.5 0 0 1-.8.4L6 8.5 2.8 10.9a.5.5 0 0 1-.8-.4V2a.5.5 0 0 1 .5-.5z" />
                  </svg>
                )}
              </button>
            )}
            <button
              onClick={handleShare}
              className="text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
              aria-label="Share link"
            >
              {copied ? (
                <span className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)]">Copied</span>
              ) : (
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 3H3a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1h5a1 1 0 0 0 1-1V7" />
                  <path d="M7 2h3v3" />
                  <path d="M5 7L10 2" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
