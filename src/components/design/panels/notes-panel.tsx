'use client';

import { useState, useCallback } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { uploadEntryFile, getPublicUrl } from '@/lib/supabase/storage';
import { createClient } from '@/lib/supabase/client';
import { ensureJpeg } from '@/lib/utils/convert-heic';
import type { PotteryDesign, DesignAction, LifecycleStage } from '@/lib/geometry/types';
import { LIFECYCLE_PIPELINE, STAGE_LABELS, STAGE_COLORS } from '@/lib/geometry/types';

interface PanelProps {
  design: PotteryDesign;
  dispatch: React.Dispatch<DesignAction>;
}

export function NotesPanel({ design, dispatch }: PanelProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [inspoUploading, setInspoUploading] = useState(false);
  const [inspoUploadError, setInspoUploadError] = useState<string | null>(null);

  const handlePhotoUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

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

      const existingCount = design.firedPhotos?.length ?? 0;

      for (let i = 0; i < files.length; i++) {
        const file = await ensureJpeg(files[i]);
        const ext = file.name.split('.').pop() ?? 'jpg';
        const slot = `fired-photo` as const;
        // Use index-based naming to avoid collisions
        const index = existingCount + i;
        const path = index === 0 && !design.firedPhotoUrl
          ? await uploadEntryFile(user.id, design.id, file, slot)
          : await (async () => {
            const supabase = createClient();
            const p = `${user.id}/${design.id}/fired-${index}.${ext}`;
            const { error } = await supabase.storage
              .from('entry-attachments')
              .upload(p, file, { upsert: true });
            if (error) throw error;
            return p;
          })();

        dispatch({ type: 'ADD_FIRED_PHOTO', path });
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      // Reset the input so the same file can be re-selected
      e.target.value = '';
    }
  }, [design.id, design.firedPhotoUrl, design.firedPhotos?.length, dispatch]);

  const handleRemovePhoto = useCallback((index: number) => {
    dispatch({ type: 'REMOVE_FIRED_PHOTO', index });
  }, [dispatch]);

  const handleInspoUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setInspoUploadError(null);
    setInspoUploading(true);

    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setInspoUploadError('Sign in to upload photos');
        return;
      }
      if (!design.id) {
        setInspoUploadError('Save the entry first');
        return;
      }

      const existingCount = design.inspoPhotos?.length ?? 0;

      for (let i = 0; i < files.length; i++) {
        const file = await ensureJpeg(files[i]);
        const ext = file.name.split('.').pop() ?? 'jpg';
        const index = existingCount + i;
        const p = `${user.id}/${design.id}/inspo-${index}.${ext}`;
        const { error } = await supabase.storage
          .from('entry-attachments')
          .upload(p, file, { upsert: true });
        if (error) throw error;
        dispatch({ type: 'ADD_INSPO_PHOTO', path: p });
      }
    } catch (err) {
      setInspoUploadError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setInspoUploading(false);
      e.target.value = '';
    }
  }, [design.id, design.inspoPhotos?.length, dispatch]);

  const handleRemoveInspo = useCallback((index: number) => {
    dispatch({ type: 'REMOVE_INSPO_PHOTO', index });
  }, [dispatch]);

  // Build inspo gallery URLs
  const inspoUrls: { path: string; url: string }[] = [];
  if (design.inspoPhotos && design.inspoPhotos.length > 0) {
    for (const path of design.inspoPhotos) {
      inspoUrls.push({ path, url: getPublicUrl(path) });
    }
  }

  // Build gallery URLs — prefer firedPhotos array, fall back to single
  const photoUrls: { path: string; url: string }[] = [];
  if (design.firedPhotos && design.firedPhotos.length > 0) {
    for (const path of design.firedPhotos) {
      photoUrls.push({ path, url: getPublicUrl(path) });
    }
  } else if (design.firedPhotoUrl) {
    photoUrls.push({ path: design.firedPhotoUrl, url: getPublicUrl(design.firedPhotoUrl) });
  }

  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-secondary)]">
        Notes
      </h3>

      {/* Lifecycle stage selector */}
      <div className="flex flex-col gap-1">
        <span className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]">
          Stage
        </span>
        <div className="flex flex-wrap gap-1">
          {[...LIFECYCLE_PIPELINE, 'reclaim' as LifecycleStage, 'seconds' as LifecycleStage].map((stage) => {
            const active = design.lifecycleStage === stage;
            return (
              <button
                key={stage}
                type="button"
                onClick={() => dispatch({ type: 'SET_LIFECYCLE_STAGE', stage })}
                className={`text-[11px] px-1.5 py-0.5 rounded-sm font-[family-name:var(--font-ibm-plex-mono)] border transition-colors cursor-pointer ${
                  active
                    ? 'text-white border-transparent'
                    : 'text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--ink-light)]'
                }`}
                style={active ? { backgroundColor: STAGE_COLORS[stage] } : undefined}
              >
                {STAGE_LABELS[stage]}
              </button>
            );
          })}
        </div>
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]">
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
        <span className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]">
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

      {/* Inspiration photos */}
      <div className="flex flex-col gap-1">
        <span className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]">
          Inspiration photo{inspoUrls.length > 1 ? 's' : ''}
        </span>

        {inspoUrls.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto scrollbar-hide pb-1">
            {inspoUrls.map((photo, i) => (
              <div key={photo.path} className="relative shrink-0 group">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.url}
                  alt={`Inspiration ${i + 1}`}
                  className="w-20 h-20 object-cover rounded-sm border border-[var(--border)]"
                />
                <button
                  onClick={() => handleRemoveInspo(i)}
                  className="absolute -top-1 -right-1 w-4 h-4 bg-[var(--ink)] text-[var(--paper)] rounded-full text-[11px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  aria-label={`Remove inspiration photo ${i + 1}`}
                >
                  x
                </button>
              </div>
            ))}
          </div>
        )}

        <label className="flex items-center justify-center gap-2 px-3 py-2 bg-[var(--ink)] text-[var(--paper)] rounded-sm cursor-pointer hover:opacity-90 transition-opacity">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
          <span className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] font-medium">
            {inspoUploading ? 'Uploading...' : inspoUrls.length > 0 ? 'Add more' : 'Upload inspiration photos'}
          </span>
          <input
            type="file"
            accept="image/*,.heic,.heif"
            multiple
            onChange={handleInspoUpload}
            disabled={inspoUploading}
            className="hidden"
          />
        </label>
        {inspoUploadError && (
          <span className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-red-600 dark:text-red-400">
            {inspoUploadError}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]">
          Fired result photo{photoUrls.length > 1 ? 's' : ''}
        </span>

        {/* Photo gallery */}
        {photoUrls.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto scrollbar-hide pb-1">
            {photoUrls.map((photo, i) => (
              <div key={photo.path} className="relative shrink-0 group">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.url}
                  alt={`Fired result ${i + 1}`}
                  className="w-20 h-20 object-cover rounded-sm border border-[var(--border)]"
                />
                <button
                  onClick={() => handleRemovePhoto(i)}
                  className="absolute -top-1 -right-1 w-4 h-4 bg-[var(--ink)] text-[var(--paper)] rounded-full text-[11px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  aria-label={`Remove photo ${i + 1}`}
                >
                  x
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Upload input — accepts multiple files */}
        <label className="flex items-center justify-center gap-2 px-3 py-2 bg-[var(--ink)] text-[var(--paper)] rounded-sm cursor-pointer hover:opacity-90 transition-opacity">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
          <span className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] font-medium">
            {uploading ? 'Uploading...' : photoUrls.length > 0 ? 'Add more photos' : 'Upload fired photos'}
          </span>
          <input
            type="file"
            accept="image/*,.heic,.heif"
            multiple
            onChange={handlePhotoUpload}
            disabled={uploading}
            className="hidden"
          />
        </label>
        {uploadError && (
          <span className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-red-600 dark:text-red-400">
            {uploadError}
          </span>
        )}
      </div>
    </section>
  );
}
