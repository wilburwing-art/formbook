'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { EntryCard, type EntryCardData } from '@/components/entry-card';
import { Avatar } from '@/components/avatar';
import { useBookmarks } from '@/hooks/use-bookmarks';
import { useFollow } from '@/hooks/use-follow';
import { FollowListModal } from '@/components/follow-list-modal';

interface ProfileData {
  id: string;
  display_name: string;
  bio: string;
  username: string;
  avatar_path: string | null;
  website_url: string | null;
  location: string;
  instagram: string;
  etsy_url: string | null;
  studio_affiliation: string;
}

export default function ProfilePage() {
  const params = useParams();
  const router = useRouter();
  const username = params.username as string;

  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [entries, setEntries] = useState<EntryCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [isOwnProfile, setIsOwnProfile] = useState(false);
  const [followModal, setFollowModal] = useState<'followers' | 'following' | null>(null);
  const { isBookmarked, toggleBookmark, isAuthenticated } = useBookmarks();
  const { isFollowing, followerCount, followingCount, toggleFollow, loading: followLoading } = useFollow(profile?.id ?? null);

  useEffect(() => {
    async function load() {
      const supabase = createClient();

      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('id, username, display_name, bio, avatar_path, website_url, location, instagram, etsy_url, studio_affiliation')
        .eq('username', username)
        .single();

      if (profileError || !profileData) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      setProfile({
        id: profileData.id,
        display_name: profileData.display_name,
        bio: profileData.bio,
        username: profileData.username,
        avatar_path: profileData.avatar_path,
        website_url: profileData.website_url,
        location: profileData.location ?? '',
        instagram: profileData.instagram ?? '',
        etsy_url: profileData.etsy_url,
        studio_affiliation: profileData.studio_affiliation ?? '',
      });

      // Own profile?
      const { data: { user } } = await supabase.auth.getUser();
      if (user && user.id === profileData.id) {
        setIsOwnProfile(true);
      }

      const { data: entryData } = await supabase
        .from('entries')
        .select('id, name, design, composed_svg, fired_photo_path, updated_at, lifecycle_stage')
        .eq('user_id', profileData.id)
        .eq('is_public', true)
        .order('updated_at', { ascending: false });

      if (entryData) {
        setEntries(
          entryData.map((row) => ({
            id: row.id,
            name: row.name,
            design: row.design as Record<string, unknown>,
            composed_svg: row.composed_svg,
            fired_photo_path: row.fired_photo_path,
            updated_at: row.updated_at,
            lifecycle_stage: row.lifecycle_stage ?? undefined,
          })),
        );
      }
      setLoading(false);
    }
    load();
  }, [username]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--paper)]">
        <div className="px-4 py-8">
          <div className="h-16 w-16 bg-[var(--border)] rounded-full animate-pulse mb-3" />
          <div className="h-6 w-32 bg-[var(--border)] rounded animate-pulse mb-2" />
          <div className="h-4 w-48 bg-[var(--border)] rounded animate-pulse" />
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="min-h-screen bg-[var(--paper)] flex items-center justify-center">
        <p className="text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
          Profile not found.
        </p>
      </div>
    );
  }

  const hasLinks = profile?.website_url || profile?.instagram || profile?.etsy_url;
  const linkClass = "text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--accent)] hover:underline";

  return (
    <div className="min-h-screen bg-[var(--paper)]">
      <header className="px-4 py-6 border-b border-[var(--border)]">
        <div className="flex items-start gap-4">
          <Avatar
            avatarPath={profile?.avatar_path ?? null}
            displayName={profile?.display_name || profile?.username || ''}
            size="lg"
          />
          <div className="flex-1 min-w-0">
            <h1 className="font-[family-name:var(--font-fraunces)] text-lg text-[var(--text)]">
              {profile?.display_name || profile?.username}
            </h1>
            <p className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
              @{profile?.username}
            </p>

            {profile?.location && (
              <p className="mt-1 flex items-center gap-1 text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                {profile.location}
              </p>
            )}

            {profile?.studio_affiliation && (
              <p className="mt-1 flex items-center gap-1 text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="9" width="18" height="13" rx="1" />
                  <path d="M3 9l9-6 9 6" />
                </svg>
                {profile.studio_affiliation}
              </p>
            )}

            {profile?.bio && (
              <p className="mt-1.5 text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]">
                {profile.bio}
              </p>
            )}

            {hasLinks && (
              <div className="mt-1.5 flex flex-wrap items-center gap-3">
                {profile?.website_url && (
                  <a href={profile.website_url} target="_blank" rel="noopener noreferrer" className={linkClass}>
                    {profile.website_url.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                  </a>
                )}
                {profile?.instagram && (
                  <a href={`https://instagram.com/${profile.instagram}`} target="_blank" rel="noopener noreferrer" className={linkClass}>
                    @{profile.instagram}
                  </a>
                )}
                {profile?.etsy_url && (
                  <a href={profile.etsy_url} target="_blank" rel="noopener noreferrer" className={linkClass}>
                    Etsy shop
                  </a>
                )}
              </div>
            )}

            {/* Stats */}
            <div className="mt-2 flex items-center gap-3 text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
              {!followLoading && (
                <>
                  <button onClick={() => setFollowModal('followers')} className="hover:text-[var(--text)] cursor-pointer">
                    <span className="text-[var(--text)]">{followerCount}</span> followers
                  </button>
                  <button onClick={() => setFollowModal('following')} className="hover:text-[var(--text)] cursor-pointer">
                    <span className="text-[var(--text)]">{followingCount}</span> following
                  </button>
                </>
              )}
              <span>
                <span className="text-[var(--text)]">{entries.length}</span> forms
              </span>
            </div>

            {/* Action button */}
            <div className="mt-3">
              {isOwnProfile ? (
                <Link
                  href="/settings"
                  className="inline-block text-[11px] px-3 py-1.5 font-[family-name:var(--font-ibm-plex-mono)] border border-[var(--border)] rounded-sm text-[var(--text-secondary)] hover:border-[var(--ink)] transition-colors"
                >
                  Edit profile
                </Link>
              ) : isAuthenticated ? (
                <button
                  onClick={toggleFollow}
                  className={`text-[11px] px-3 py-1.5 font-[family-name:var(--font-ibm-plex-mono)] rounded-sm transition-colors cursor-pointer ${
                    isFollowing
                      ? 'bg-[var(--ink)] text-[var(--paper)]'
                      : 'border border-[var(--ink)] text-[var(--ink)]'
                  }`}
                >
                  {isFollowing ? 'Following' : 'Follow'}
                </button>
              ) : (
                <button
                  onClick={() => router.push(`/auth?returnTo=${encodeURIComponent(`/profile/${username}`)}`)}
                  className="text-[11px] px-3 py-1.5 font-[family-name:var(--font-ibm-plex-mono)] border border-[var(--ink)] text-[var(--ink)] rounded-sm cursor-pointer"
                >
                  Follow
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {entries.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20">
          <p className="text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
            No public forms.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 px-4 py-4 pb-8">
          {entries.map((entry) => (
            <EntryCard
              key={entry.id}
              entry={entry}
              isBookmarked={isBookmarked(entry.id)}
              onToggleBookmark={toggleBookmark}
              isAuthenticated={isAuthenticated}
            />
          ))}
        </div>
      )}

      {followModal && profile && (
        <FollowListModal
          userId={profile.id}
          mode={followModal}
          onClose={() => setFollowModal(null)}
        />
      )}
    </div>
  );
}
