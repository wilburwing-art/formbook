'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { Avatar } from '@/components/avatar';

interface FollowUser {
  username: string;
  display_name: string;
  avatar_path: string | null;
}

interface FollowListModalProps {
  userId: string;
  mode: 'followers' | 'following';
  onClose: () => void;
}

export function FollowListModal({ userId, mode, onClose }: FollowListModalProps) {
  const [users, setUsers] = useState<FollowUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const supabase = createClient();

      if (mode === 'followers') {
        const { data } = await supabase
          .from('follows')
          .select('profiles!follows_follower_id_fkey ( username, display_name, avatar_path )')
          .eq('followed_id', userId);

        if (data) {
          setUsers(
            data
              .map((row) => {
                const p = row.profiles as unknown as FollowUser | null;
                return p ? { username: p.username, display_name: p.display_name, avatar_path: p.avatar_path } : null;
              })
              .filter((u): u is FollowUser => u !== null),
          );
        }
      } else {
        const { data } = await supabase
          .from('follows')
          .select('profiles!follows_followed_id_fkey ( username, display_name, avatar_path )')
          .eq('follower_id', userId);

        if (data) {
          setUsers(
            data
              .map((row) => {
                const p = row.profiles as unknown as FollowUser | null;
                return p ? { username: p.username, display_name: p.display_name, avatar_path: p.avatar_path } : null;
              })
              .filter((u): u is FollowUser => u !== null),
          );
        }
      }

      setLoading(false);
    }
    load();
  }, [userId, mode]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      {/* Card */}
      <div className="relative z-10 w-full max-w-sm mx-4 bg-[var(--surface)] border border-[var(--border)] rounded-sm shadow-lg">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)]">
          <h2 className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-secondary)]">
            {mode === 'followers' ? 'Followers' : 'Following'}
          </h2>
          <button
            onClick={onClose}
            className="text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer text-lg leading-none"
            aria-label="Close"
          >
            &times;
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="h-4 w-24 bg-[var(--border)] rounded animate-pulse" />
            </div>
          ) : users.length === 0 ? (
            <p className="text-center py-8 text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
              {mode === 'followers' ? 'No followers yet.' : 'Not following anyone.'}
            </p>
          ) : (
            <ul>
              {users.map((user) => (
                <li key={user.username}>
                  <Link
                    href={`/profile/${user.username}`}
                    onClick={onClose}
                    className="flex items-center gap-3 px-4 py-2.5 hover:bg-[var(--border)] transition-colors"
                  >
                    <Avatar avatarPath={user.avatar_path} displayName={user.display_name || user.username} size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text)] truncate">
                        {user.display_name || user.username}
                      </p>
                      <p className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
                        @{user.username}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
