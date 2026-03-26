import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import EntryClient from './entry-client';

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();

  const { data } = await supabase
    .from('entries')
    .select('name, design')
    .eq('id', id)
    .eq('is_public', true)
    .single();

  if (!data) {
    return { title: 'Entry not found — Formbook' };
  }

  const design = data.design as {
    clayBody?: { name?: string };
    firingNotes?: string;
  };

  const description = [
    design.clayBody?.name,
    design.firingNotes ? design.firingNotes.slice(0, 100) : null,
  ]
    .filter(Boolean)
    .join(' — ') || 'A pottery form on Formbook';

  return {
    title: `${data.name} — Formbook`,
    description,
    openGraph: {
      title: data.name,
      description,
      type: 'article',
      siteName: 'Formbook',
    },
    twitter: {
      card: 'summary',
      title: data.name,
      description,
    },
  };
}

export default async function EntryPage({ params }: Props) {
  const { id } = await params;
  return <EntryClient id={id} />;
}
