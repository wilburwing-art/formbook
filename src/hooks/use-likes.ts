'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';

export function useLikes() {
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      setIsAuthenticated(true);

      const { data } = await supabase
        .from('likes')
        .select('entry_id')
        .eq('user_id', user.id);

      if (data) {
        setLikedIds(new Set(data.map((l) => l.entry_id)));
      }
    }
    load();
  }, []);

  const isLiked = useCallback(
    (entryId: string) => likedIds.has(entryId),
    [likedIds],
  );

  const toggleLike = useCallback(
    async (entryId: string) => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const wasLiked = likedIds.has(entryId);

      // Optimistic update
      setLikedIds((prev) => {
        const next = new Set(prev);
        if (wasLiked) {
          next.delete(entryId);
        } else {
          next.add(entryId);
        }
        return next;
      });

      if (wasLiked) {
        const { error } = await supabase
          .from('likes')
          .delete()
          .eq('user_id', user.id)
          .eq('entry_id', entryId);

        if (error) {
          setLikedIds((prev) => new Set(prev).add(entryId));
        }
      } else {
        const { error } = await supabase
          .from('likes')
          .insert({ user_id: user.id, entry_id: entryId });

        if (error) {
          setLikedIds((prev) => {
            const next = new Set(prev);
            next.delete(entryId);
            return next;
          });
        }
      }
    },
    [likedIds],
  );

  return { isLiked, toggleLike, isAuthenticated };
}
