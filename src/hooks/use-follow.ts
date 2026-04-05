'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';

export function useFollow(targetUserId: string | null) {
  const [isFollowing, setIsFollowing] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!targetUserId) {
      setLoading(false);
      return;
    }

    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();

      if (user) {
        setIsAuthenticated(true);
        setCurrentUserId(user.id);

        // Check if current user follows target
        const { data: followRow } = await supabase
          .from('follows')
          .select('follower_id')
          .eq('follower_id', user.id)
          .eq('followed_id', targetUserId)
          .maybeSingle();

        setIsFollowing(!!followRow);
      }

      // Follower count (people following targetUser)
      const { count: followers } = await supabase
        .from('follows')
        .select('*', { count: 'exact', head: true })
        .eq('followed_id', targetUserId);

      setFollowerCount(followers ?? 0);

      // Following count (people targetUser follows)
      const { count: following } = await supabase
        .from('follows')
        .select('*', { count: 'exact', head: true })
        .eq('follower_id', targetUserId);

      setFollowingCount(following ?? 0);
      setLoading(false);
    }
    load();
  }, [targetUserId]);

  const toggleFollow = useCallback(async () => {
    if (!targetUserId || !currentUserId) return;
    if (currentUserId === targetUserId) return; // no self-follow

    const supabase = createClient();
    const wasFollowing = isFollowing;

    // Optimistic
    setIsFollowing(!wasFollowing);
    setFollowerCount((c) => c + (wasFollowing ? -1 : 1));

    if (wasFollowing) {
      const { error } = await supabase
        .from('follows')
        .delete()
        .eq('follower_id', currentUserId)
        .eq('followed_id', targetUserId);

      if (error) {
        setIsFollowing(true);
        setFollowerCount((c) => c + 1);
      }
    } else {
      const { error } = await supabase
        .from('follows')
        .insert({ follower_id: currentUserId, followed_id: targetUserId });

      if (error) {
        setIsFollowing(false);
        setFollowerCount((c) => c - 1);
      } else {
        // In-app notification for followed user
        supabase.from('notifications').insert({
          user_id: targetUserId,
          type: 'follow',
          actor_id: currentUserId,
        }).then(() => {});
      }
    }
  }, [targetUserId, currentUserId, isFollowing]);

  return { isFollowing, followerCount, followingCount, toggleFollow, isAuthenticated, loading };
}
