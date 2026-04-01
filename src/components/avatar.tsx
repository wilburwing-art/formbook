'use client';

import { getAvatarUrl } from '@/lib/supabase/storage';

const SIZES = {
  sm: 24,
  md: 40,
  lg: 64,
} as const;

interface AvatarProps {
  avatarPath: string | null;
  displayName: string;
  size?: keyof typeof SIZES;
  className?: string;
}

export function Avatar({ avatarPath, displayName, size = 'md', className }: AvatarProps) {
  const px = SIZES[size];
  const initial = displayName.trim().charAt(0).toUpperCase() || '?';
  const fontSize = size === 'sm' ? 11 : size === 'md' ? 16 : 24;

  if (avatarPath) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={getAvatarUrl(avatarPath)}
        alt={displayName}
        width={px}
        height={px}
        className={`rounded-full object-cover shrink-0 ${className ?? ''}`}
        style={{ width: px, height: px }}
      />
    );
  }

  return (
    <div
      className={`rounded-full bg-[var(--border)] flex items-center justify-center shrink-0 ${className ?? ''}`}
      style={{ width: px, height: px }}
    >
      <span
        className="font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)] select-none"
        style={{ fontSize }}
      >
        {initial}
      </span>
    </div>
  );
}
