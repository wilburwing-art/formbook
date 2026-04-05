'use client';

import Link from 'next/link';
import { Avatar } from '@/components/avatar';
import type { NotificationWithActor } from '@/lib/supabase/types';

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function notificationText(n: NotificationWithActor): string {
  const actor = n.actor?.display_name || n.actor?.username || 'Someone';
  const entry = n.entry?.name ? `"${n.entry.name}"` : 'your form';

  switch (n.type) {
    case 'like': return `${actor} liked ${entry}`;
    case 'comment': return `${actor} commented on ${entry}`;
    case 'follow': return `${actor} started following you`;
    case 'mention': return `${actor} mentioned you on ${entry}`;
    case 'bookmark': return `${actor} saved ${entry}`;
    default: return `${actor} interacted with ${entry}`;
  }
}

function notificationHref(n: NotificationWithActor): string {
  if (n.type === 'follow' && n.actor?.username) return `/profile/${n.actor.username}`;
  if (n.entry_id) return `/entry/${n.entry_id}`;
  return '/activity';
}

interface NotificationItemProps {
  notification: NotificationWithActor;
  onRead: (id: string) => void;
}

export function NotificationItem({ notification: n, onRead }: NotificationItemProps) {
  const actorName = n.actor?.display_name || n.actor?.username || 'Someone';

  return (
    <Link
      href={notificationHref(n)}
      onClick={() => { if (!n.read) onRead(n.id); }}
      className={`flex items-start gap-2 px-3 py-2 hover:bg-[var(--surface)] transition-colors ${
        n.read ? 'opacity-60' : ''
      }`}
    >
      <Avatar avatarPath={n.actor?.avatar_path ?? null} displayName={actorName} size="sm" />
      <div className="flex-1 min-w-0">
        <p className="text-[12px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text)] leading-snug">
          {notificationText(n)}
        </p>
        <span className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
          {relativeTime(n.created_at)}
        </span>
      </div>
      {!n.read && (
        <span className="w-2 h-2 rounded-full bg-[var(--accent)] shrink-0 mt-1.5" />
      )}
    </Link>
  );
}
