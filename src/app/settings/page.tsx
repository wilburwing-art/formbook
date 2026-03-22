'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';

export default function SettingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        router.push(`/auth?returnTo=${encodeURIComponent('/settings')}`);
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('username, display_name, bio')
        .eq('id', user.id)
        .single();

      if (profile) {
        setUsername(profile.username);
        setDisplayName(profile.display_name);
        setBio(profile.bio);
      }
      setLoading(false);
    }
    load();
  }, [router]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    setSaving(true);

    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setError('Not authenticated');
      setSaving(false);
      return;
    }

    const { error: updateError } = await supabase
      .from('profiles')
      .update({
        username: username.trim().toLowerCase(),
        display_name: displayName.trim(),
        bio: bio.trim(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id);

    if (updateError) {
      if (updateError.code === '23505') {
        setError('Username already taken');
      } else {
        setError(updateError.message);
      }
    } else {
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    }
    setSaving(false);
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--paper)]">
        <div className="h-4 w-24 bg-[var(--border)] rounded animate-pulse" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--paper)]">
      <div className="w-full max-w-sm p-6">
        <h1 className="text-center font-[family-name:var(--font-fraunces)] text-xl text-[var(--text)] mb-6">
          Settings
        </h1>

        <form onSubmit={handleSave} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]">
              Username
            </span>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              pattern="[a-z0-9_-]+"
              title="Lowercase letters, numbers, underscores, hyphens"
              className="px-3 py-2 text-xs font-[family-name:var(--font-ibm-plex-mono)] border border-[var(--border)] rounded-sm bg-[var(--surface)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]">
              Display name
            </span>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="px-3 py-2 text-xs font-[family-name:var(--font-ibm-plex-mono)] border border-[var(--border)] rounded-sm bg-[var(--surface)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]">
              Bio
            </span>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
              className="px-3 py-2 text-xs font-[family-name:var(--font-ibm-plex-mono)] border border-[var(--border)] rounded-sm bg-[var(--surface)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)] resize-none"
            />
          </label>

          {error && (
            <p className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--accent)]">
              {error}
            </p>
          )}
          {success && (
            <p className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-green-600 dark:text-green-400">
              Saved
            </p>
          )}

          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save'}
          </Button>
        </form>
      </div>
    </div>
  );
}
