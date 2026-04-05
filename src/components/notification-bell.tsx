'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useNotifications } from '@/hooks/use-notifications';
import { NotificationItem } from '@/components/notification-item';

export function NotificationBell() {
  const { notifications, unreadCount, markAsRead, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close on click outside
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer p-1"
        aria-label="Notifications"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 bg-[var(--accent)] rounded-full flex items-center justify-center">
            <span className="text-[8px] font-[family-name:var(--font-ibm-plex-mono)] text-white leading-none">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1 w-80 max-h-96 overflow-y-auto bg-[var(--paper)] border border-[var(--border)] rounded-sm shadow-lg z-30">
          <div className="flex items-center justify-between px-3 py-2 border-b border-[var(--border)]">
            <span className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] uppercase">
              Notifications
            </span>
            {unreadCount > 0 && (
              <button
                onClick={() => markAllRead()}
                className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--accent)] hover:underline cursor-pointer"
              >
                Mark all read
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <p className="px-3 py-4 text-[12px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)] text-center">
              No notifications yet.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {notifications.slice(0, 10).map((n) => (
                <NotificationItem key={n.id} notification={n} onRead={markAsRead} />
              ))}
            </div>
          )}

          <Link
            href="/activity"
            onClick={() => setOpen(false)}
            className="block px-3 py-2 text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--accent)] text-center border-t border-[var(--border)] hover:bg-[var(--surface)]"
          >
            View all activity
          </Link>
        </div>
      )}
    </div>
  );
}
