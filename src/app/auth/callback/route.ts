import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const returnTo = searchParams.get('returnTo');

  if (code) {
    const supabase = await createClient();
    await supabase.auth.exchangeCodeForSession(code);
  }

  // Redirect to returnTo if it's a same-origin path, otherwise /library
  const destination = returnTo && returnTo.startsWith('/') ? returnTo : '/library';
  return NextResponse.redirect(`${origin}${destination}`);
}
