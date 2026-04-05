import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { sendEmail } from '@/lib/email/send';
import { newEntryEmail } from '@/lib/email/templates/new-entry';
import { bookmarkEmail } from '@/lib/email/templates/bookmark';
import { commentEmail } from '@/lib/email/templates/comment';
import { likeEmail } from '@/lib/email/templates/like';
import { mentionEmail } from '@/lib/email/templates/mention';

// Force dynamic — this route is called via webhook, not pre-rendered
export const dynamic = 'force-dynamic';

function createServiceClient() {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { cookies: { getAll: () => [], setAll: () => {} } },
  );
}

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
  const origin = request.headers.get('origin') ?? '';
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://formbook-nine.vercel.app';

  // Allow: matching API key (external webhooks) OR same-origin (client-side calls)
  const isSameOrigin = origin === siteUrl || origin === 'http://localhost:3000';
  const hasValidKey = expectedKey && apiKey === expectedKey;

  if (!isSameOrigin && !hasValidKey) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const { type, payload } = body;

  const supabase = createServiceClient();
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

    if (type === 'inquiry') {
      const { entry_id, entry_name, entry_owner_id, message, sender_name } = payload;
      const entryUrl = `${baseUrl}/entry/${entry_id}`;

      // Get entry owner's email
      const { data: userData } = await supabase.auth.admin.getUserById(entry_owner_id);
      if (!userData?.user?.email) return NextResponse.json({ sent: 0 });

      await sendEmail({
        to: userData.user.email,
        subject: `Inquiry about "${entry_name}" on Formbook`,
        html: `
          <div style="font-family: 'IBM Plex Mono', monospace; color: #1c1917; max-width: 480px;">
            <h2 style="font-family: Georgia, serif; font-size: 18px; font-weight: 400;">
              ${entry_name}
            </h2>
            <p style="font-size: 13px; color: #57534e;">
              ${sender_name} is interested in this piece:
            </p>
            <blockquote style="margin: 12px 0; padding: 12px 16px; border-left: 3px solid #d4896a; background: #fafaf9; font-size: 13px; color: #1c1917;">
              ${message.replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>')}
            </blockquote>
            <a href="${entryUrl}"
               style="display: inline-block; margin-top: 12px; padding: 8px 16px; font-size: 12px; color: #fff; background: #1c1917; text-decoration: none; border-radius: 2px;">
              View the piece
            </a>
            <p style="margin-top: 24px; font-size: 10px; color: #a8a29e;">
              This inquiry was sent via Formbook. Reply directly to discuss further.
            </p>
          </div>
        `,
      });

      return NextResponse.json({ sent: 1 });
    }

    if (type === 'comment') {
      const { entry_id, entry_name, entry_owner_id, commenter_name, comment_body } = payload;
      const entryUrl = `${baseUrl}/entry/${entry_id}`;

      const { data: ownerPrefs } = await supabase
        .from('notification_preferences')
        .select('email_enabled, notify_commented')
        .eq('user_id', entry_owner_id)
        .single();

      if (!ownerPrefs?.email_enabled || !ownerPrefs?.notify_commented) {
        return NextResponse.json({ sent: 0 });
      }

      const { data: userData } = await supabase.auth.admin.getUserById(entry_owner_id);
      if (!userData?.user?.email) return NextResponse.json({ sent: 0 });

      const email = commentEmail({
        entryName: entry_name,
        commenterName: commenter_name,
        commentBody: comment_body,
        entryUrl,
      });
      await sendEmail({ to: userData.user.email, ...email });

      return NextResponse.json({ sent: 1 });
    }

    if (type === 'like') {
      const { entry_id, entry_name, entry_owner_id, liker_name } = payload;
      const entryUrl = `${baseUrl}/entry/${entry_id}`;

      const { data: ownerPrefs } = await supabase
        .from('notification_preferences')
        .select('email_enabled, notify_liked')
        .eq('user_id', entry_owner_id)
        .single();

      if (!ownerPrefs?.email_enabled || !ownerPrefs?.notify_liked) {
        return NextResponse.json({ sent: 0 });
      }

      const { data: userData } = await supabase.auth.admin.getUserById(entry_owner_id);
      if (!userData?.user?.email) return NextResponse.json({ sent: 0 });

      const email = likeEmail({ entryName: entry_name, likerName: liker_name, entryUrl });
      await sendEmail({ to: userData.user.email, ...email });

      return NextResponse.json({ sent: 1 });
    }

    if (type === 'mention') {
      const { entry_id, entry_name, mentioned_user_id, mentioner_name, comment_body } = payload;
      const entryUrl = `${baseUrl}/entry/${entry_id}`;

      const { data: prefs } = await supabase
        .from('notification_preferences')
        .select('email_enabled, notify_mentioned')
        .eq('user_id', mentioned_user_id)
        .single();

      if (!prefs?.email_enabled || !prefs?.notify_mentioned) {
        return NextResponse.json({ sent: 0 });
      }

      const { data: userData } = await supabase.auth.admin.getUserById(mentioned_user_id);
      if (!userData?.user?.email) return NextResponse.json({ sent: 0 });

      const email = mentionEmail({ entryName: entry_name, mentionerName: mentioner_name, commentBody: comment_body, entryUrl });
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
