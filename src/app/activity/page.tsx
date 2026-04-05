'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useNotifications } from '@/hooks/use-notifications';
import { NotificationItem } from '@/components/notification-item';

function dateGroup(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - d.getTime()) / 86400000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return 'This week';
  return 'Earlier';
}

export default function ActivityPage() {
  const router = useRouter();
  const { notifications, loading, unreadCount, markAsRead, markAllRead } = useNotifications();

  // Auth check
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) router.push(`/auth?returnTo=${encodeURIComponent('/activity')}`);
    });
  }, [router]);

  // Group notifications by date
  const groups: { label: string; items: typeof notifications }[] = [];
  let currentGroup: string | null = null;
  for (const n of notifications) {
    const g = dateGroup(n.created_at);
    if (g !== currentGroup) {
      currentGroup = g;
      groups.push({ label: g, items: [] });
    }
    groups[groups.length - 1].items.push(n);
  }

  return (
    <div className="min-h-screen bg-[var(--paper)]">
      <header className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
        <h1 className="font-[family-name:var(--font-fraunces)] text-base text-[var(--text)]">
          Activity
        </h1>
        {unreadCount > 0 && (
          <button
            onClick={() => markAllRead()}
            className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--accent)] hover:underline cursor-pointer"
          >
            Mark all as read
          </button>
        )}
      </header>

      <div className="max-w-2xl mx-auto">
        {loading ? (
          <div className="px-4 py-8">
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-[var(--border)] animate-pulse" />
                  <div className="h-3 w-48 bg-[var(--border)] rounded animate-pulse" />
                </div>
              ))}
            </div>
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <p className="text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
              No activity yet. When people interact with your work, it will show up here.
            </p>
          </div>
        ) : (
          groups.map((group) => (
            <div key={group.label}>
              <h2 className="px-4 py-2 text-[10px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-muted)] bg-[var(--surface)] border-b border-[var(--border)]">
                {group.label}
              </h2>
              <div className="divide-y divide-[var(--border)]">
                {group.items.map((n) => (
                  <NotificationItem key={n.id} notification={n} onRead={markAsRead} />
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
