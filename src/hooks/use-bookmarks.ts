'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';

export function useBookmarks() {
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      setIsAuthenticated(true);

      const { data } = await supabase
        .from('bookmarks')
        .select('entry_id')
        .eq('user_id', user.id);

      if (data) {
        setBookmarkedIds(new Set(data.map((b) => b.entry_id)));
      }
    }
    load();
  }, []);

  const isBookmarked = useCallback(
    (entryId: string) => bookmarkedIds.has(entryId),
    [bookmarkedIds],
  );

  const toggleBookmark = useCallback(
    async (entryId: string) => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const wasBookmarked = bookmarkedIds.has(entryId);

      // Optimistic update
      setBookmarkedIds((prev) => {
        const next = new Set(prev);
        if (wasBookmarked) {
          next.delete(entryId);
        } else {
          next.add(entryId);
        }
        return next;
      });

      if (wasBookmarked) {
        const { error } = await supabase
          .from('bookmarks')
          .delete()
          .eq('user_id', user.id)
          .eq('entry_id', entryId);

        if (error) {
          // Rollback
          setBookmarkedIds((prev) => new Set(prev).add(entryId));
        }
      } else {
        const { error } = await supabase
          .from('bookmarks')
          .insert({ user_id: user.id, entry_id: entryId });

        if (error) {
          // Rollback
          setBookmarkedIds((prev) => {
            const next = new Set(prev);
            next.delete(entryId);
            return next;
          });
        }
      }
    },
    [bookmarkedIds],
  );

  return { isBookmarked, toggleBookmark, isAuthenticated };
}
