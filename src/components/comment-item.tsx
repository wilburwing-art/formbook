'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { Avatar } from '@/components/avatar';
import type { CommentWithAuthor } from '@/lib/supabase/types';

/** Parse @username mentions in comment body and render as profile links. */
function renderBody(body: string): ReactNode[] {
  const parts = body.split(/(@[\w.-]+)/g);
  return parts.map((part, i) => {
    if (part.startsWith('@')) {
      const username = part.slice(1);
      return (
        <Link key={i} href={`/profile/${username}`} className="text-[var(--accent)] hover:underline">
          {part}
        </Link>
      );
    }
    return part;
  });
}

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

interface CommentItemProps {
  comment: CommentWithAuthor;
  canDelete: boolean;
  onDelete: (id: string) => void;
}

export function CommentItem({ comment, canDelete, onDelete }: CommentItemProps) {
  const name = comment.author?.display_name || comment.author?.username || 'Unknown';

  return (
    <div className="flex gap-2.5 py-3">
      <div className="flex-shrink-0 pt-0.5">
        <Avatar
          avatarPath={comment.author?.avatar_path ?? null}
          displayName={name}
          size="sm"
        />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2">
          {comment.author?.username ? (
            <Link
              href={`/profile/${comment.author.username}`}
              className="text-[12px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text)] hover:underline font-medium"
            >
              {name}
            </Link>
          ) : (
            <span className="text-[12px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text)] font-medium">
              {name}
            </span>
          )}
          <span className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
            {relativeTime(comment.created_at)}
          </span>
          {canDelete && (
            <button
              onClick={() => onDelete(comment.id)}
              className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer ml-auto"
            >
              delete
            </button>
          )}
        </div>
        <p className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] whitespace-pre-wrap mt-0.5 leading-relaxed">
          {renderBody(comment.body)}
        </p>
      </div>
    </div>
  );
}
