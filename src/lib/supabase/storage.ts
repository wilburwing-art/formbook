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

export async function uploadEntryPhotos(
  userId: string,
  entryId: string,
  files: File[],
  prefix = 'fired',
): Promise<string[]> {
  const paths: string[] = [];
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const ext = file.name.split('.').pop() ?? 'jpg';
    const path = `${userId}/${entryId}/${prefix}-${i}.${ext}`;
    const supabase = createClient();

    const { error } = await supabase.storage
      .from('entry-attachments')
      .upload(path, file, { upsert: true });

    if (error) throw error;
    paths.push(path);
  }
  return paths;
}

export function getAvatarUrl(path: string): string {
  const supabase = createClient();
  const { data } = supabase.storage
    .from('profile-avatars')
    .getPublicUrl(path);
  return data.publicUrl;
}

export function getPublicUrl(path: string): string {
  const supabase = createClient();
  const { data } = supabase.storage
    .from('entry-attachments')
    .getPublicUrl(path);
  return data.publicUrl;
}
