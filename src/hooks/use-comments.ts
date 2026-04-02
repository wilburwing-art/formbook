'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { CommentWithAuthor } from '@/lib/supabase/types';

interface UseCommentsReturn {
  comments: CommentWithAuthor[];
  loading: boolean;
  postComment: (body: string, entryName?: string) => Promise<boolean>;
  deleteComment: (commentId: string) => Promise<void>;
  commentCount: number;
}

export function useComments(entryId: string, entryOwnerId: string): UseCommentsReturn {
  const [comments, setComments] = useState<CommentWithAuthor[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data } = await supabase
        .from('comments')
        .select('id, entry_id, user_id, body, created_at, profiles!comments_user_id_fkey ( username, display_name, avatar_path )')
        .eq('entry_id', entryId)
        .order('created_at', { ascending: true });

      if (data) {
        const mapped: CommentWithAuthor[] = data.map((row) => {
          const profile = row.profiles as unknown as { username: string; display_name: string; avatar_path: string | null } | null;
          return {
            id: row.id,
            entry_id: row.entry_id,
            user_id: row.user_id,
            body: row.body,
            created_at: row.created_at,
            author: profile,
          };
        });
        setComments(mapped);
      }
      setLoading(false);
    }
    load();
  }, [entryId]);

  const postComment = useCallback(async (body: string, entryName?: string): Promise<boolean> => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;

    // Get current user's profile for optimistic update
    const { data: profile } = await supabase
      .from('profiles')
      .select('username, display_name, avatar_path')
      .eq('id', user.id)
      .single();

    const tempId = crypto.randomUUID();
    const optimistic: CommentWithAuthor = {
      id: tempId,
      entry_id: entryId,
      user_id: user.id,
      body,
      created_at: new Date().toISOString(),
      author: profile ?? null,
    };

    // Optimistic append
    setComments((prev) => [...prev, optimistic]);

    const { data: inserted, error } = await supabase
      .from('comments')
      .insert({ entry_id: entryId, user_id: user.id, body })
      .select('id, created_at')
      .single();

    if (error || !inserted) {
      // Rollback
      setComments((prev) => prev.filter((c) => c.id !== tempId));
      return false;
    }

    // Replace temp with real data
    setComments((prev) =>
      prev.map((c) =>
        c.id === tempId ? { ...c, id: inserted.id, created_at: inserted.created_at } : c,
      ),
    );

    // Notify entry owner (skip self)
    if (user.id !== entryOwnerId) {
      fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'comment',
          payload: {
            entry_id: entryId,
            entry_name: entryName ?? '',
            entry_owner_id: entryOwnerId,
            commenter_name: profile?.display_name ?? profile?.username ?? 'Someone',
            comment_body: body,
          },
        }),
      }).catch(() => { /* fire and forget */ });
    }

    return true;
  }, [entryId, entryOwnerId]);

  const deleteComment = useCallback(async (commentId: string) => {
    const supabase = createClient();

    const removed = comments.find((c) => c.id === commentId);
    // Optimistic remove
    setComments((prev) => prev.filter((c) => c.id !== commentId));

    const { error } = await supabase
      .from('comments')
      .delete()
      .eq('id', commentId);

    if (error && removed) {
      // Rollback
      setComments((prev) => {
        const next = [...prev, removed];
        next.sort((a, b) => a.created_at.localeCompare(b.created_at));
        return next;
      });
    }
  }, [comments]);

  return {
    comments,
    loading,
    postComment,
    deleteComment,
    commentCount: comments.length,
  };
}
