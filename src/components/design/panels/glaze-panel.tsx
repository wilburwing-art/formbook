'use client';

import { useState, useMemo, useRef, useEffect } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { GLAZES, GLAZE_CATEGORY_LABELS, type GlazeCategory } from '@/lib/geometry/glazes';
import type { PotteryDesign, DesignAction } from '@/lib/geometry/types';

interface PanelProps {
  design: PotteryDesign;
  dispatch: React.Dispatch<DesignAction>;
}

// Build flat list of all glaze entries for search
const ALL_GLAZES = Object.entries(GLAZES).map(([key, glaze]) => ({
  key,
  label: glaze.code ? `${glaze.code} ${glaze.name}` : glaze.name,
  searchText: [glaze.code, glaze.name, glaze.brand, glaze.series, glaze.color]
    .filter(Boolean)
    .join(' ')
    .toLowerCase(),
  category: glaze.category,
}));

const CATEGORY_ORDER: GlazeCategory[] = [
  'amaco-potters-choice',
  'amaco-celadon',
  'amaco-satin-matte',
  'amaco-shino',
  'amaco-teachers-palette',
  'mayco-stoneware',
  'coyote',
  'laguna',
  'clayscapes',
  'spectrum',
  'custom-recipe',
];

export function GlazePanel({ design, dispatch }: PanelProps) {
  const [search, setSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const glazes = design.glazes;

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    const matches = q
      ? ALL_GLAZES.filter((g) => g.searchText.includes(q))
      : ALL_GLAZES;

    // Group by category
    const groups = new Map<GlazeCategory, typeof matches>();
    for (const m of matches) {
      if (!groups.has(m.category)) groups.set(m.category, []);
      groups.get(m.category)!.push(m);
    }
    return CATEGORY_ORDER
      .filter((cat) => groups.has(cat))
      .map((cat) => ({
        label: GLAZE_CATEGORY_LABELS[cat],
        options: groups.get(cat)!,
      }));
  }, [search]);

  const flatFiltered = useMemo(
    () => filtered.flatMap((g) => g.options),
    [filtered],
  );

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Scroll highlighted item into view
  useEffect(() => {
    if (!listRef.current || !isOpen) return;
    const el = listRef.current.querySelector(`[data-idx="${highlightIndex}"]`);
    if (el) el.scrollIntoView({ block: 'nearest' });
  }, [highlightIndex, isOpen]);

  function addGlaze(key: string) {
    dispatch({ type: 'ADD_GLAZE', glazeKey: key });
    setSearch('');
    setIsOpen(false);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        setIsOpen(true);
        e.preventDefault();
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIndex((i) => Math.min(i + 1, flatFiltered.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (flatFiltered[highlightIndex]) addGlaze(flatFiltered[highlightIndex].key);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h3 className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-secondary)]">
          Glazes
        </h3>
        <a
          href="https://glazy.org"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--accent)] underline"
        >
          Glazy.org
        </a>
      </div>

      {glazes.length === 0 && (
        <p className="text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
          No glazes added.
        </p>
      )}

      {glazes.map((g, i) => {
        const data = GLAZES[g.key];
        return (
          <div
            key={`${g.key}-${i}`}
            className="border border-[var(--border)] rounded-sm p-2 flex flex-col gap-2"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text)] truncate">
                  {g.name}
                </p>
                <p className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)] truncate">
                  {g.brand} &middot; {g.cone} &middot; {g.surface}
                </p>
              </div>
              <div className="flex items-center gap-0.5 shrink-0">
                {i > 0 && (
                  <button
                    onClick={() => dispatch({ type: 'REORDER_GLAZES', from: i, to: i - 1 })}
                    className="w-5 h-5 flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                    aria-label="Move up"
                  >
                    <svg width="8" height="8" viewBox="0 0 8 8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 1v6M1 4l3-3 3 3" />
                    </svg>
                  </button>
                )}
                {i < glazes.length - 1 && (
                  <button
                    onClick={() => dispatch({ type: 'REORDER_GLAZES', from: i, to: i + 1 })}
                    className="w-5 h-5 flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                    aria-label="Move down"
                  >
                    <svg width="8" height="8" viewBox="0 0 8 8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 7V1M1 4l3 3 3-3" />
                    </svg>
                  </button>
                )}
                <button
                  onClick={() => dispatch({ type: 'REMOVE_GLAZE', index: i })}
                  className="w-5 h-5 flex items-center justify-center text-[var(--text-muted)] hover:text-red-500 cursor-pointer"
                  aria-label={`Remove ${g.name}`}
                >
                  <svg width="8" height="8" viewBox="0 0 8 8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                    <line x1="1" y1="1" x2="7" y2="7" />
                    <line x1="7" y1="1" x2="1" y2="7" />
                  </svg>
                </button>
              </div>
            </div>

            {data && (
              <div className="flex flex-col gap-1.5">
                <dl className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]">
                  <dt>Color</dt>
                  <dd className="text-[var(--text)]">{data.color}</dd>
                  <dt>Atmosphere</dt>
                  <dd className="text-[var(--text)]">{data.atmosphere}</dd>
                  {data.application && (
                    <>
                      <dt>Application</dt>
                      <dd className="text-[var(--text)]">{data.application}</dd>
                    </>
                  )}
                  {data.foodSafe && (
                    <>
                      <dt>Food safe</dt>
                      <dd className="text-[var(--text)]">{data.foodSafe}</dd>
                    </>
                  )}
                  {data.layering && (
                    <>
                      <dt>Layering</dt>
                      <dd className="text-[var(--text)]">{data.layering}</dd>
                    </>
                  )}
                </dl>
                {data.studioNotes && (
                  <p className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)] leading-relaxed">
                    {data.studioNotes}
                  </p>
                )}
                <div className="flex gap-3">
                  {data.brandUrl && (
                    <a
                      href={data.brandUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--accent)] underline"
                    >
                      product page ↗
                    </a>
                  )}
                  {data.recipeSource?.includes('glazy.org') && (
                    <a
                      href={data.recipeSource.startsWith('http') ? data.recipeSource : `https://${data.recipeSource}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--accent)] underline"
                    >
                      Glazy recipe ↗
                    </a>
                  )}
                  {data.glazySearch && !data.recipeSource?.includes('glazy.org') && (
                    <a
                      href={`https://glazy.org/search?search=${encodeURIComponent(data.glazySearch)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--accent)] underline"
                    >
                      find on Glazy ↗
                    </a>
                  )}
                </div>
              </div>
            )}

            <Textarea
              placeholder="Glaze notes (application, thickness, layering...)"
              value={g.notes}
              onChange={(e) =>
                dispatch({ type: 'SET_GLAZE_NOTES', index: i, notes: e.target.value })
              }
              rows={2}
              className="text-xs"
            />
          </div>
        );
      })}

      <div ref={containerRef} className="relative">
        <input
          ref={inputRef}
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setIsOpen(true);
            setHighlightIndex(0);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search glazes by name, code, brand, color..."
          className="w-full px-2 py-1.5 text-[13px] font-[family-name:var(--font-ibm-plex-mono)] bg-[var(--surface)] border border-[var(--border)] rounded-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
        />
        {isOpen && flatFiltered.length > 0 && (
          <div
            ref={listRef}
            className="absolute z-50 left-0 right-0 mt-0.5 max-h-[240px] overflow-y-auto bg-[var(--surface)] border border-[var(--border)] rounded-sm shadow-lg"
          >
            {(() => {
              let idx = 0;
              return filtered.map((cat) => (
                <div key={cat.label}>
                  <div className="px-2 py-1 text-[11px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-muted)] bg-[var(--surface)] sticky top-0">
                    {cat.label}
                  </div>
                  {cat.options.map((opt) => {
                    const currentIdx = idx++;
                    return (
                      <button
                        key={opt.key}
                        data-idx={currentIdx}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          addGlaze(opt.key);
                        }}
                        onMouseEnter={() => setHighlightIndex(currentIdx)}
                        className={`w-full text-left px-2 py-1 text-[13px] font-[family-name:var(--font-ibm-plex-mono)] cursor-pointer ${
                          currentIdx === highlightIndex
                            ? 'bg-[var(--accent)] text-white'
                            : 'text-[var(--text)] hover:bg-[var(--border)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              ));
            })()}
          </div>
        )}
        {isOpen && flatFiltered.length === 0 && search && (
          <div className="absolute z-50 left-0 right-0 mt-0.5 px-2 py-2 text-xs font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)] bg-[var(--surface)] border border-[var(--border)] rounded-sm">
            No glazes match &ldquo;{search}&rdquo;
          </div>
        )}
      </div>
    </section>
  );
}
