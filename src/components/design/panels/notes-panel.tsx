'use client';

import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { uploadEntryFile, getPublicUrl } from '@/lib/supabase/storage';
import { createClient } from '@/lib/supabase/client';
import { ensureJpeg } from '@/lib/utils/convert-heic';
import type { PotteryDesign, DesignAction, LifecycleStage } from '@/lib/geometry/types';
import { LIFECYCLE_PIPELINE, STAGE_LABELS, STAGE_COLORS } from '@/lib/geometry/types';
import { searchTerms, TERMS_BY_CATEGORY } from '@/lib/glossary/pottery-terms';

interface PanelProps {
  design: PotteryDesign;
  dispatch: React.Dispatch<DesignAction>;
  isPublic?: boolean;
  isAuthenticated?: boolean;
  hasSavedEntry?: boolean;
  onTogglePublic?: () => Promise<void>;
}

// ---- Post Preview (mirrors feed card layout) --------------------------------

function PostPreview({ design }: { design: PotteryDesign }) {
  const photoUrl = design.firedPhotos?.[0]
    ? getPublicUrl(design.firedPhotos[0])
    : design.firedPhotoUrl
      ? getPublicUrl(design.firedPhotoUrl)
      : null;

  const clay = design.clayBody?.name;
  const glaze = design.glazes?.[0]?.name;
  const cone = design.clayBody?.cone ?? design.glazes?.[0]?.cone;
  const h = design.vessel?.heightMm;
  const w = design.vessel?.rimDiameterMm;
  const dims = h && w ? `${Math.round(h)} × ${Math.round(w)} mm` : null;
  const tags = design.tags ?? [];
  const schedule = design.firingSchedule?.name;

  const metaParts: string[] = [];
  if (clay) metaParts.push(clay);
  if (glaze) metaParts.push(glaze);
  if (cone) metaParts.push(`cone ${cone}`);
  if (dims) metaParts.push(dims);
  if (schedule) metaParts.push(schedule);

  return (
    <div className="border border-[var(--border)] rounded-sm overflow-hidden bg-[var(--paper)]">
      {/* Image area */}
      <div className="aspect-[3/4] bg-[var(--paper-warm)] flex items-center justify-center overflow-hidden">
        {photoUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={photoUrl} alt={design.meta.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full border border-dashed border-[var(--ink-faint)] flex items-center justify-center">
            <span className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--ink-faint)]">
              {design.meta.name || 'Untitled'}
            </span>
          </div>
        )}
      </div>

      {/* Metadata footer */}
      <div className="px-2 py-1.5 border-t border-[var(--border)]">
        <div className="flex items-center gap-1.5">
          <p className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text)] truncate flex-1">
            {design.meta.name || 'Untitled'}
          </p>
          {design.lifecycleStage && design.lifecycleStage !== 'throwing' && (
            <span
              className="shrink-0 text-[7px] px-1 py-0.5 rounded-sm text-white font-[family-name:var(--font-ibm-plex-mono)]"
              style={{ backgroundColor: STAGE_COLORS[design.lifecycleStage] ?? '#a8a29e' }}
            >
              {STAGE_LABELS[design.lifecycleStage] ?? design.lifecycleStage}
            </span>
          )}
        </div>

        {/* Adaptive metadata strip */}
        {(metaParts.length > 0 || tags.length > 0) && (
          <div className="mt-0.5 flex flex-wrap items-center gap-x-1 gap-y-0.5">
            {metaParts.length > 0 && (
              <span className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
                {metaParts.join(' · ')}
              </span>
            )}
            {tags.map((tag) => (
              <span
                key={tag}
                className="text-[9px] px-1 py-px rounded-sm bg-[var(--border)] text-[var(--text-secondary)] font-[family-name:var(--font-ibm-plex-mono)]"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ---- Tag Input with glossary autocomplete -----------------------------------

function TagInput({ tags, dispatch }: { tags: string[]; dispatch: React.Dispatch<DesignAction> }) {
  const [search, setSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(0);
  const [browsing, setBrowsing] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const suggestions = useMemo(() => {
    if (!search.trim()) return [];
    return searchTerms(search).filter((t) => !tags.includes(t.term));
  }, [search, tags]);

  useEffect(() => {
    setHighlightIndex(0);
  }, [suggestions]);

  useEffect(() => {
    if (!isOpen) return;
    const el = listRef.current?.querySelector(`[data-idx="${highlightIndex}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [highlightIndex, isOpen]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function addTag(tag: string) {
    const trimmed = tag.trim();
    if (!trimmed || tags.includes(trimmed)) return;
    dispatch({ type: 'ADD_TAG', tag: trimmed });
    setSearch('');
    setIsOpen(false);
    inputRef.current?.focus();
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen && suggestions.length > 0) {
        setIsOpen(true);
      } else {
        setHighlightIndex((i) => Math.min(i + 1, suggestions.length - 1));
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (isOpen && suggestions[highlightIndex]) {
        addTag(suggestions[highlightIndex].term);
      } else if (search.trim()) {
        addTag(search);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <span className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]">
        Techniques & tags
      </span>

      {/* Tag chips */}
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-0.5 text-[11px] px-1.5 py-0.5 rounded-sm bg-[var(--border)] text-[var(--text)] font-[family-name:var(--font-ibm-plex-mono)]"
            >
              {tag}
              <button
                onClick={() => dispatch({ type: 'REMOVE_TAG', tag })}
                className="text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer ml-0.5"
                aria-label={`Remove ${tag}`}
              >
                &times;
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Search input + dropdown */}
      <div ref={containerRef} className="relative">
        <input
          ref={inputRef}
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setIsOpen(e.target.value.trim().length > 0);
          }}
          onFocus={() => {
            if (search.trim() && suggestions.length > 0) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder="e.g., sgraffito, celadon, wood fired..."
          className="w-full px-2 py-1.5 text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text)] bg-[var(--surface)] border border-[var(--border)] rounded-sm focus:outline-none focus:border-[var(--accent)]"
        />

        {isOpen && suggestions.length > 0 && (
          <div
            ref={listRef}
            className="absolute left-0 right-0 top-full mt-0.5 max-h-48 overflow-y-auto bg-[var(--surface)] border border-[var(--border)] rounded-sm shadow-md z-50"
          >
            {suggestions.map((term, idx) => (
              <button
                key={term.term}
                data-idx={idx}
                onMouseDown={(e) => {
                  e.preventDefault();
                  addTag(term.term);
                }}
                onMouseEnter={() => setHighlightIndex(idx)}
                className={`w-full text-left px-2 py-1.5 cursor-pointer ${
                  idx === highlightIndex ? 'bg-[var(--border)]' : ''
                }`}
              >
                <span className="text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text)]">
                  {term.term}
                </span>
                <span className="ml-1.5 text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
                  {term.category}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Browse terms expandable */}
      <button
        onClick={() => setBrowsing((b) => !b)}
        className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--accent)] underline cursor-pointer text-left"
      >
        {browsing ? 'Hide terms' : 'Browse terms'}
      </button>

      {browsing && (
        <div className="border border-[var(--border)] rounded-sm max-h-64 overflow-y-auto">
          {Array.from(TERMS_BY_CATEGORY.entries()).map(([category, terms]) => (
            <div key={category} className="px-2 py-1.5 border-b border-[var(--border)] last:border-b-0">
              <p className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] uppercase mb-1">
                {category}
              </p>
              <div className="flex flex-wrap gap-1">
                {terms.map((t) => {
                  const added = tags.includes(t.term);
                  return (
                    <button
                      key={t.term}
                      onClick={() => {
                        if (added) {
                          dispatch({ type: 'REMOVE_TAG', tag: t.term });
                        } else {
                          dispatch({ type: 'ADD_TAG', tag: t.term });
                        }
                      }}
                      className={`text-[10px] px-1 py-0.5 rounded-sm font-[family-name:var(--font-ibm-plex-mono)] cursor-pointer border transition-colors ${
                        added
                          ? 'bg-[var(--ink)] text-[var(--paper)] border-[var(--ink)]'
                          : 'text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--ink-light)]'
                      }`}
                      title={t.description}
                    >
                      {t.term}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---- Main Panel -------------------------------------------------------------

export function NotesPanel({ design, dispatch, isPublic = false, isAuthenticated = false, hasSavedEntry = false, onTogglePublic }: PanelProps) {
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
      {/* Post preview */}
      <div className="flex flex-col gap-1">
        <span className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-secondary)]">
          Post preview
        </span>
        <PostPreview design={design} />
      </div>

      <div className="border-t border-[var(--border)]" />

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
        label="Notes"
        value={design.firingNotes}
        onChange={(e) => dispatch({ type: 'SET_NOTES', notes: e.target.value })}
        rows={4}
        placeholder="Process notes, observations, what you'd do differently..."
      />

      {/* Technique tags */}
      <TagInput tags={design.tags ?? []} dispatch={dispatch} />

      {/* Fired result photos */}
      <div className="flex flex-col gap-1">
        <span className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]">
          Fired result photo{photoUrls.length > 1 ? 's' : ''}
        </span>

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

      {/* Publish button */}
      <div className="border-t border-[var(--border)] pt-3">
        {!isAuthenticated ? (
          <p className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
            Sign in to publish
          </p>
        ) : !hasSavedEntry ? (
          <p className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
            Save first to publish
          </p>
        ) : (
          <button
            onClick={onTogglePublic}
            className={`w-full text-[13px] px-3 py-2 rounded-sm font-[family-name:var(--font-ibm-plex-mono)] cursor-pointer border transition-colors ${
              isPublic
                ? 'bg-[var(--ink)] text-[var(--paper)] border-[var(--ink)]'
                : 'text-[var(--text)] border-[var(--border)] hover:border-[var(--ink)]'
            }`}
          >
            {isPublic ? 'Published' : 'Publish'}
          </button>
        )}
      </div>
    </section>
  );
}
