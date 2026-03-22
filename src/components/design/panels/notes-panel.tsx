'use client';

import { useState, useCallback } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { uploadEntryFile, getPublicUrl } from '@/lib/supabase/storage';
import { createClient } from '@/lib/supabase/client';
import type { PotteryDesign, DesignAction } from '@/lib/geometry/types';

interface PanelProps {
  design: PotteryDesign;
  dispatch: React.Dispatch<DesignAction>;
}

export function NotesPanel({ design, dispatch }: PanelProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handlePhotoUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    setUploading(true);

    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setUploadError('Sign in to upload photos');
        return;
      }
      if (!design.id) {
        setUploadError('Save the entry first');
        return;
      }

      const path = await uploadEntryFile(user.id, design.id, file, 'fired-photo');
      dispatch({ type: 'SET_FIRED_PHOTO_URL', url: path });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  }, [design.id, dispatch]);

  const firedPhotoPublicUrl = design.firedPhotoUrl
    ? getPublicUrl(design.firedPhotoUrl)
    : null;

  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-secondary)]">
        Notes
      </h3>
      <label className="flex flex-col gap-1">
        <span className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]">
          Form name
        </span>
        <input
          type="text"
          value={design.meta.name}
          onChange={(e) => dispatch({ type: 'SET_NAME', name: e.target.value })}
          className="w-full px-2 py-1.5 text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text)] bg-[var(--surface)] border border-[var(--border)] rounded-sm focus:outline-none focus:border-[var(--accent)]"
        />
      </label>
      <Textarea
        label="Firing notes"
        value={design.firingNotes}
        onChange={(e) => dispatch({ type: 'SET_NOTES', notes: e.target.value })}
        rows={4}
        placeholder="Cone, atmosphere, glaze notes..."
      />
      <label className="flex flex-col gap-1">
        <span className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]">
          Inspiration URL
        </span>
        <input
          type="url"
          value={design.inspirationUrl ?? ''}
          onChange={(e) => dispatch({ type: 'SET_INSPIRATION_URL', url: e.target.value })}
          placeholder="https://..."
          className="w-full px-2 py-1.5 text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text)] bg-[var(--surface)] border border-[var(--border)] rounded-sm focus:outline-none focus:border-[var(--accent)]"
        />
      </label>
      <div className="flex flex-col gap-1">
        <span className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]">
          Fired result photo
        </span>
        {firedPhotoPublicUrl && (
          <img
            src={firedPhotoPublicUrl}
            alt="Fired result"
            className="w-full max-h-40 object-cover rounded-sm border border-[var(--border)]"
          />
        )}
        <input
          type="file"
          accept="image/*"
          onChange={handlePhotoUpload}
          disabled={uploading}
          className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]"
        />
        {uploading && (
          <span className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
            Uploading...
          </span>
        )}
        {uploadError && (
          <span className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-red-600 dark:text-red-400">
            {uploadError}
          </span>
        )}
      </div>
    </section>
  );
}
