'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { ensureJpeg, resizeImage } from '@/lib/utils/convert-heic';
import { Avatar } from '@/components/avatar';
import { Button } from '@/components/ui/button';

const CATEGORIES = [
  'Bowls', 'Flat Forms', 'Drinking Vessels', 'Bakeware', 'Storage',
  'Vases', 'Pitchers', 'Planters', 'Brewing', 'Accessories',
  'Pet', 'Fermentation', 'Lighting', 'Decorative', 'Smoking',
  'Small Forms', 'Garden', 'Custom',
];

const DIGEST_OPTIONS = [
  { value: 'instant', label: 'Instant' },
  { value: 'daily', label: 'Daily digest' },
  { value: 'weekly', label: 'Weekly digest' },
  { value: 'never', label: 'Never' },
];

interface NotifPrefs {
  email_enabled: boolean;
  push_enabled: boolean;
  notify_new_public: boolean;
  notify_bookmarked: boolean;
  notify_followed_artist: boolean;
  category_filters: string[];
  saved_searches: { query: string; notify: boolean }[];
  digest_frequency: string;
}

const DEFAULT_PREFS: NotifPrefs = {
  email_enabled: true,
  push_enabled: false,
  notify_new_public: true,
  notify_bookmarked: true,
  notify_followed_artist: true,
  category_filters: [],
  saved_searches: [],
  digest_frequency: 'instant',
};

export default function SettingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [avatarPath, setAvatarPath] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [location, setLocation] = useState('');
  const [instagram, setInstagram] = useState('');
  const [etsyUrl, setEtsyUrl] = useState('');
  const [studioAffiliation, setStudioAffiliation] = useState('');

  const [prefs, setPrefs] = useState<NotifPrefs>(DEFAULT_PREFS);
  const [newSearch, setNewSearch] = useState('');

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
        .select('username, display_name, bio, avatar_path, website_url, location, instagram, etsy_url, studio_affiliation')
        .eq('id', user.id)
        .single();

      if (profile) {
        setUsername(profile.username);
        setDisplayName(profile.display_name);
        setBio(profile.bio);
        setAvatarPath(profile.avatar_path);
        setWebsiteUrl(profile.website_url ?? '');
        setLocation(profile.location ?? '');
        setInstagram(profile.instagram ?? '');
        setEtsyUrl(profile.etsy_url ?? '');
        setStudioAffiliation((profile as Record<string, unknown>).studio_affiliation as string ?? '');
      }

      const { data: notifPrefs } = await supabase
        .from('notification_preferences')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (notifPrefs) {
        setPrefs({
          email_enabled: notifPrefs.email_enabled,
          push_enabled: notifPrefs.push_enabled,
          notify_new_public: notifPrefs.notify_new_public,
          notify_bookmarked: notifPrefs.notify_bookmarked,
          notify_followed_artist: notifPrefs.notify_followed_artist,
          category_filters: notifPrefs.category_filters ?? [],
          saved_searches: (notifPrefs.saved_searches as { query: string; notify: boolean }[]) ?? [],
          digest_frequency: notifPrefs.digest_frequency,
        });
      }

      setLoading(false);
    }
    load();
  }, [router]);

  const toggleCategory = useCallback((cat: string) => {
    setPrefs(prev => {
      const filters = prev.category_filters.includes(cat)
        ? prev.category_filters.filter(c => c !== cat)
        : [...prev.category_filters, cat];
      return { ...prev, category_filters: filters };
    });
  }, []);

  const addSavedSearch = useCallback(() => {
    const q = newSearch.trim();
    if (!q) return;
    setPrefs(prev => ({
      ...prev,
      saved_searches: [...prev.saved_searches, { query: q, notify: true }],
    }));
    setNewSearch('');
  }, [newSearch]);

  const removeSavedSearch = useCallback((index: number) => {
    setPrefs(prev => ({
      ...prev,
      saved_searches: prev.saved_searches.filter((_, i) => i !== index),
    }));
  }, []);

  const toggleSearchNotify = useCallback((index: number) => {
    setPrefs(prev => ({
      ...prev,
      saved_searches: prev.saved_searches.map((s, i) =>
        i === index ? { ...s, notify: !s.notify } : s
      ),
    }));
  }, []);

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

    // Upload avatar if changed
    let finalAvatarPath = avatarPath;
    if (avatarFile) {
      const ext = avatarFile.name.split('.').pop() ?? 'jpg';
      const path = `${user.id}/avatar.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('profile-avatars')
        .upload(path, avatarFile, { upsert: true });
      if (uploadError) {
        setError(uploadError.message);
        setSaving(false);
        return;
      }
      finalAvatarPath = path;
    }

    // Save profile
    const { error: profileError } = await supabase
      .from('profiles')
      .update({
        username: username.trim().toLowerCase(),
        display_name: displayName.trim(),
        bio: bio.trim(),
        avatar_path: finalAvatarPath,
        website_url: websiteUrl.trim() || null,
        location: location.trim(),
        instagram: instagram.trim().replace(/^@/, ''),
        etsy_url: etsyUrl.trim() || null,
        studio_affiliation: studioAffiliation.trim(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id);

    if (profileError) {
      if (profileError.code === '23505') {
        setError('Username already taken');
      } else {
        setError(profileError.message);
      }
      setSaving(false);
      return;
    }

    // Save notification preferences
    const { error: prefsError } = await supabase
      .from('notification_preferences')
      .upsert({
        user_id: user.id,
        ...prefs,
        updated_at: new Date().toISOString(),
      });

    if (prefsError) {
      setError(prefsError.message);
    } else {
      setAvatarPath(finalAvatarPath);
      setAvatarFile(null);
      if (avatarPreview) {
        URL.revokeObjectURL(avatarPreview);
        setAvatarPreview(null);
      }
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

  const inputClass = "px-3 py-2 text-xs font-[family-name:var(--font-ibm-plex-mono)] border border-[var(--border)] rounded-sm bg-[var(--surface)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)]";
  const labelClass = "text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]";
  const sectionClass = "text-[11px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-muted)] tracking-wide";

  return (
    <div className="min-h-screen bg-[var(--paper)]">
      <div className="max-w-lg mx-auto px-4 py-8">
        <h1 className="text-center font-[family-name:var(--font-fraunces)] text-xl text-[var(--text)] mb-8">
          Settings
        </h1>

        <form onSubmit={handleSave} className="flex flex-col gap-8">
          {/* ---- Profile ---- */}
          <section className="flex flex-col gap-3">
            <h2 className={sectionClass}>Profile</h2>

            {/* Avatar */}
            <div className="flex items-center gap-3">
              {avatarPreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarPreview} alt="Preview" className="w-16 h-16 rounded-full object-cover shrink-0" />
              ) : (
                <Avatar avatarPath={avatarPath} displayName={displayName || username} size="lg" />
              )}
              <label className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--accent)] underline cursor-pointer">
                Change photo
                <input
                  type="file"
                  accept="image/*,.heic,.heif"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const jpeg = await ensureJpeg(file);
                    const converted = await resizeImage(jpeg, 512);
                    setAvatarFile(converted);
                    if (avatarPreview) URL.revokeObjectURL(avatarPreview);
                    setAvatarPreview(URL.createObjectURL(converted));
                    e.target.value = '';
                  }}
                />
              </label>
            </div>

            <label className="flex flex-col gap-1">
              <span className={labelClass}>Username</span>
              <input type="text" value={username} onChange={(e) => setUsername(e.target.value)}
                required pattern="[a-z0-9_-]+" title="Lowercase letters, numbers, underscores, hyphens"
                className={inputClass} />
            </label>
            <label className="flex flex-col gap-1">
              <span className={labelClass}>Display name</span>
              <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)}
                className={inputClass} />
            </label>
            <label className="flex flex-col gap-1">
              <span className={labelClass}>Bio</span>
              <textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={3}
                className={`${inputClass} resize-none`} />
            </label>
            <label className="flex flex-col gap-1">
              <span className={labelClass}>Website</span>
              <input type="url" value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://yoursite.com" className={inputClass} />
            </label>
            <label className="flex flex-col gap-1">
              <span className={labelClass}>Location</span>
              <input type="text" value={location} onChange={(e) => setLocation(e.target.value)}
                placeholder="Portland, OR" className={inputClass} />
            </label>
            <label className="flex flex-col gap-1">
              <span className={labelClass}>Instagram</span>
              <input type="text" value={instagram} onChange={(e) => setInstagram(e.target.value)}
                placeholder="your_handle" className={inputClass} />
            </label>
            <label className="flex flex-col gap-1">
              <span className={labelClass}>Etsy shop</span>
              <input type="url" value={etsyUrl} onChange={(e) => setEtsyUrl(e.target.value)}
                placeholder="https://etsy.com/shop/..." className={inputClass} />
            </label>
            <label className="flex flex-col gap-1">
              <span className={labelClass}>Studio affiliation</span>
              <input type="text" value={studioAffiliation} onChange={(e) => setStudioAffiliation(e.target.value)}
                placeholder="e.g. Watershed Ceramic Center" className={inputClass} />
            </label>
          </section>

          {/* ---- Notifications ---- */}
          <section className="flex flex-col gap-4">
            <h2 className={sectionClass}>Notifications</h2>

            {/* Global toggles */}
            <div className="flex flex-col gap-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={prefs.email_enabled}
                  onChange={() => setPrefs(p => ({ ...p, email_enabled: !p.email_enabled }))}
                  className="accent-[var(--accent)]" />
                <span className={labelClass}>Email notifications</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={prefs.push_enabled}
                  onChange={() => setPrefs(p => ({ ...p, push_enabled: !p.push_enabled }))}
                  className="accent-[var(--accent)]" />
                <span className={labelClass}>Push notifications</span>
              </label>
            </div>

            {/* Trigger types */}
            {(prefs.email_enabled || prefs.push_enabled) && (
              <div className="flex flex-col gap-2 pl-1 border-l-2 border-[var(--border)] ml-1">
                <span className={`${labelClass} mb-1`}>Notify me when...</span>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={prefs.notify_new_public}
                    onChange={() => setPrefs(p => ({ ...p, notify_new_public: !p.notify_new_public }))}
                    className="accent-[var(--accent)]" />
                  <span className={labelClass}>A new form is posted publicly</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={prefs.notify_bookmarked}
                    onChange={() => setPrefs(p => ({ ...p, notify_bookmarked: !p.notify_bookmarked }))}
                    className="accent-[var(--accent)]" />
                  <span className={labelClass}>Someone saves my form</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={prefs.notify_followed_artist}
                    onChange={() => setPrefs(p => ({ ...p, notify_followed_artist: !p.notify_followed_artist }))}
                    className="accent-[var(--accent)]" />
                  <span className={labelClass}>An artist I follow posts</span>
                </label>
              </div>
            )}

            {/* Digest frequency */}
            {(prefs.email_enabled || prefs.push_enabled) && (
              <label className="flex flex-col gap-1">
                <span className={labelClass}>Digest frequency</span>
                <select value={prefs.digest_frequency}
                  onChange={(e) => setPrefs(p => ({ ...p, digest_frequency: e.target.value }))}
                  className={inputClass}>
                  {DIGEST_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </label>
            )}

            {/* Category filters */}
            {(prefs.email_enabled || prefs.push_enabled) && prefs.notify_new_public && (
              <div className="flex flex-col gap-2">
                <span className={labelClass}>
                  Only notify for these categories
                  <span className="text-[var(--text-muted)] ml-1">(none selected = all)</span>
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORIES.map(cat => {
                    const active = prefs.category_filters.includes(cat);
                    return (
                      <button key={cat} type="button" onClick={() => toggleCategory(cat)}
                        className={`text-xs px-2 py-1 rounded-sm font-[family-name:var(--font-ibm-plex-mono)] border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[var(--ink)] text-[var(--paper)] border-[var(--ink)]'
                            : 'text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--ink)]'
                        }`}>
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Saved searches */}
            {(prefs.email_enabled || prefs.push_enabled) && (
              <div className="flex flex-col gap-2">
                <span className={labelClass}>Saved search alerts</span>
                {prefs.saved_searches.map((s, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input type="checkbox" checked={s.notify}
                      onChange={() => toggleSearchNotify(i)}
                      className="accent-[var(--accent)]" />
                    <span className="flex-1 text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text)]">
                      {s.query}
                    </span>
                    <button type="button" onClick={() => removeSavedSearch(i)}
                      className="text-xs text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer">
                      x
                    </button>
                  </div>
                ))}
                <div className="flex gap-2">
                  <input type="text" value={newSearch} onChange={(e) => setNewSearch(e.target.value)}
                    placeholder="e.g. ramen bowl, teapot..."
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSavedSearch(); } }}
                    className={`flex-1 ${inputClass}`} />
                  <button type="button" onClick={addSavedSearch}
                    className="text-[13px] px-2 py-1 font-[family-name:var(--font-ibm-plex-mono)] border border-[var(--border)] rounded-sm text-[var(--text-secondary)] hover:bg-[var(--border)] cursor-pointer">
                    Add
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* ---- Save ---- */}
          {error && (
            <p className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--accent)]">
              {error}
            </p>
          )}
          {success && (
            <p className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-green-600 dark:text-green-400">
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
