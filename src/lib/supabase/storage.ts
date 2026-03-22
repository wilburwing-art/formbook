import { createClient } from './client';

export async function uploadEntryFile(
  userId: string,
  entryId: string,
  file: File,
  slot: 'fired-photo',
): Promise<string> {
  const supabase = createClient();
  const ext = file.name.split('.').pop() ?? 'jpg';
  const path = `${userId}/${entryId}/${slot}.${ext}`;

  const { error } = await supabase.storage
    .from('entry-attachments')
    .upload(path, file, { upsert: true });

  if (error) throw error;
  return path;
}

export function getPublicUrl(path: string): string {
  const supabase = createClient();
  const { data } = supabase.storage
    .from('entry-attachments')
    .getPublicUrl(path);
  return data.publicUrl;
}
