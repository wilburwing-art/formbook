'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useComments } from '@/hooks/use-comments';
import { CommentItem } from '@/components/comment-item';

interface CommentsSectionProps {
  entryId: string;
  entryOwnerId: string;
  entryName: string;
  isAuthenticated: boolean;
  currentUserId: string | null;
  isOwner: boolean;
}

const MAX_LENGTH = 2000;

export function CommentsSection({
  entryId,
  entryOwnerId,
  entryName,
  isAuthenticated,
  currentUserId,
  isOwner,
}: CommentsSectionProps) {
  const router = useRouter();
  const { comments, loading, postComment, deleteComment, commentCount } = useComments(entryId, entryOwnerId);
  const [body, setBody] = useState('');
  const [posting, setPosting] = useState(false);

  async function handlePost() {
    const trimmed = body.trim();
    if (!trimmed || posting) return;

    if (!isAuthenticated) {
      router.push(`/auth?returnTo=${encodeURIComponent(`/entry/${entryId}`)}`);
      return;
    }

    setPosting(true);
    const ok = await postComment(trimmed, entryName);
    if (ok) setBody('');
    setPosting(false);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handlePost();
    }
  }

  return (
    <section className="mt-6 border-t border-[var(--border)] pt-6">
      <h3 className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-secondary)] mb-4">
        Comments{commentCount > 0 ? ` (${commentCount})` : ''}
      </h3>

      {/* Input */}
      {isAuthenticated ? (
        <div className="flex flex-col gap-2 mb-4">
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value.slice(0, MAX_LENGTH))}
            onKeyDown={handleKeyDown}
            placeholder="Leave a comment..."
            rows={3}
            className="w-full px-2 py-1.5 text-xs font-[family-name:var(--font-ibm-plex-mono)] border border-[var(--border)] rounded-sm bg-[var(--paper)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)] resize-none"
          />
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
              {body.length}/{MAX_LENGTH}
            </span>
            <button
              onClick={handlePost}
              disabled={!body.trim() || posting}
              className="px-3 py-1.5 text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--paper)] bg-[var(--ink)] rounded-sm hover:opacity-90 cursor-pointer disabled:opacity-50"
            >
              {posting ? 'Posting...' : 'Post'}
            </button>
          </div>
        </div>
      ) : (
        <p className="text-[12px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)] mb-4">
          <a
            href={`/auth?returnTo=${encodeURIComponent(`/entry/${entryId}`)}`}
            className="text-[var(--accent)] hover:underline"
          >
            Sign in
          </a>
          {' '}to leave a comment.
        </p>
      )}

      {/* List */}
      {loading ? (
        <p className="text-[12px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
          Loading comments...
        </p>
      ) : comments.length === 0 ? (
        <p className="text-[12px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
          No comments yet.
        </p>
      ) : (
        <div className="divide-y divide-[var(--border)]">
          {comments.map((c) => (
            <CommentItem
              key={c.id}
              comment={c}
              canDelete={isOwner || c.user_id === currentUserId}
              onDelete={deleteComment}
            />
          ))}
        </div>
      )}
    </section>
  );
}
