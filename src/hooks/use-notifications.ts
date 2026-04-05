'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { NotificationWithActor } from '@/lib/supabase/types';

interface UseNotificationsReturn {
  notifications: NotificationWithActor[];
  unreadCount: number;
  loading: boolean;
  markAsRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  refresh: () => Promise<void>;
}

export function useNotifications(): UseNotificationsReturn {
  const [notifications, setNotifications] = useState<NotificationWithActor[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchNotifications = useCallback(async () => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }

    const { data } = await supabase
      .from('notifications')
      .select('id, user_id, type, actor_id, entry_id, comment_id, body, read, created_at, profiles!notifications_actor_id_fkey ( username, display_name, avatar_path ), entries ( name )')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(20);

    if (data) {
      const mapped: NotificationWithActor[] = data.map((row) => {
        const actor = row.profiles as unknown as { username: string; display_name: string; avatar_path: string | null } | null;
        const entry = row.entries as unknown as { name: string } | null;
        return {
          id: row.id,
          user_id: row.user_id,
          type: row.type as NotificationWithActor['type'],
          actor_id: row.actor_id,
          entry_id: row.entry_id,
          comment_id: row.comment_id,
          body: row.body,
          read: row.read,
          created_at: row.created_at,
          actor,
          entry,
        };
      });
      setNotifications(mapped);
      setUnreadCount(mapped.filter((n) => !n.read).length);
    }
    setLoading(false);
  }, []);

  const fetchUnreadCount = useCallback(async () => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { count } = await supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('read', false);

    setUnreadCount(count ?? 0);
  }, []);

  useEffect(() => {
    fetchNotifications();

    // Poll unread count every 30s
    intervalRef.current = setInterval(fetchUnreadCount, 30000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [fetchNotifications, fetchUnreadCount]);

  const markAsRead = useCallback(async (id: string) => {
    const supabase = createClient();
    await supabase.from('notifications').update({ read: true }).eq('id', id);
    setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, read: true } : n));
    setUnreadCount((c) => Math.max(0, c - 1));
  }, []);

  const markAllRead = useCallback(async () => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from('notifications').update({ read: true }).eq('user_id', user.id).eq('read', false);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
  }, []);

  return { notifications, unreadCount, loading, markAsRead, markAllRead, refresh: fetchNotifications };
}
