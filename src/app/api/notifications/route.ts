import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { sendEmail } from '@/lib/email/send';
import { newEntryEmail } from '@/lib/email/templates/new-entry';
import { bookmarkEmail } from '@/lib/email/templates/bookmark';

/**
 * POST /api/notifications
 *
 * Handles notification dispatch. Called by Supabase webhooks or
 * client-side after specific actions (bookmark, new public entry).
 *
 * Body: { type: 'new_entry' | 'bookmark', payload: {...} }
 */
export async function POST(request: Request) {
  const apiKey = request.headers.get('x-api-key');
  const expectedKey = process.env.NOTIFICATION_API_KEY;

  // Require API key for webhook calls (optional for development)
  if (expectedKey && apiKey !== expectedKey) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const { type, payload } = body;

  const supabase = await createClient();
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://formbook-nine.vercel.app';

  try {
    if (type === 'new_entry') {
      // A new public entry was posted. Notify users who have notify_new_public = true.
      const { entry_id, entry_name, artist_name, artist_id, category } = payload;
      const entryUrl = `${baseUrl}/entry/${entry_id}`;

      // Get users who want notifications for new public entries
      const { data: prefs } = await supabase
        .from('notification_preferences')
        .select('user_id, category_filters, saved_searches, email_enabled, digest_frequency')
        .eq('notify_new_public', true)
        .eq('email_enabled', true)
        .neq('user_id', artist_id); // Don't notify the author

      if (!prefs) return NextResponse.json({ sent: 0 });

      let sent = 0;
      for (const pref of prefs) {
        // Check category filter
        if (pref.category_filters.length > 0 && category && !pref.category_filters.includes(category)) {
          continue;
        }

        // Skip if digest mode (handled by a separate cron)
        if (pref.digest_frequency !== 'instant') continue;

        // Get user email from auth
        const { data: userData } = await supabase.auth.admin.getUserById(pref.user_id);
        if (!userData?.user?.email) continue;

        const email = newEntryEmail({ entryName: entry_name, artistName: artist_name, entryUrl });
        await sendEmail({ to: userData.user.email, ...email });
        sent++;
      }

      // Also notify followers of this artist
      const { data: followers } = await supabase
        .from('follows')
        .select('follower_id')
        .eq('followed_id', artist_id);

      if (followers) {
        for (const follow of followers) {
          const { data: followerPrefs } = await supabase
            .from('notification_preferences')
            .select('email_enabled, notify_followed_artist, digest_frequency')
            .eq('user_id', follow.follower_id)
            .single();

          if (!followerPrefs?.email_enabled || !followerPrefs?.notify_followed_artist) continue;
          if (followerPrefs.digest_frequency !== 'instant') continue;

          const { data: userData } = await supabase.auth.admin.getUserById(follow.follower_id);
          if (!userData?.user?.email) continue;

          const email = newEntryEmail({ entryName: entry_name, artistName: artist_name, entryUrl });
          await sendEmail({ to: userData.user.email, ...email });
          sent++;
        }
      }

      return NextResponse.json({ sent });
    }

    if (type === 'bookmark') {
      const { entry_id, entry_name, entry_owner_id, saver_name } = payload;
      const entryUrl = `${baseUrl}/entry/${entry_id}`;

      // Notify the entry owner
      const { data: ownerPrefs } = await supabase
        .from('notification_preferences')
        .select('email_enabled, notify_bookmarked')
        .eq('user_id', entry_owner_id)
        .single();

      if (!ownerPrefs?.email_enabled || !ownerPrefs?.notify_bookmarked) {
        return NextResponse.json({ sent: 0 });
      }

      const { data: userData } = await supabase.auth.admin.getUserById(entry_owner_id);
      if (!userData?.user?.email) return NextResponse.json({ sent: 0 });

      const email = bookmarkEmail({ entryName: entry_name, saverName: saver_name, entryUrl });
      await sendEmail({ to: userData.user.email, ...email });

      return NextResponse.json({ sent: 1 });
    }

    return NextResponse.json({ error: 'Unknown notification type' }, { status: 400 });
  } catch (err) {
    console.error('Notification error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal error' },
      { status: 500 },
    );
  }
}
