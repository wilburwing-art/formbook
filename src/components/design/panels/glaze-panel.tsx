'use client';

import { useState } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { GLAZES, GLAZE_CATEGORY_LABELS, type GlazeCategory } from '@/lib/geometry/glazes';
import type { PotteryDesign, DesignAction } from '@/lib/geometry/types';

interface PanelProps {
  design: PotteryDesign;
  dispatch: React.Dispatch<DesignAction>;
}

// Build categorized options from GLAZES
const GLAZE_CATEGORIES: { label: string; options: { value: string; label: string }[] }[] = (() => {
  const groups = new Map<GlazeCategory, { value: string; label: string }[]>();
  for (const [key, glaze] of Object.entries(GLAZES)) {
    const cat = glaze.category;
    if (!groups.has(cat)) groups.set(cat, []);
    const displayName = glaze.code
      ? `${glaze.code} ${glaze.name}`
      : glaze.name;
    groups.get(cat)!.push({ value: key, label: displayName });
  }
  const order: GlazeCategory[] = [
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
  return order
    .filter((cat) => groups.has(cat))
    .map((cat) => ({
      label: GLAZE_CATEGORY_LABELS[cat],
      options: groups.get(cat)!,
    }));
})();

const FIRST_GLAZE_KEY = Object.keys(GLAZES)[0];

export function GlazePanel({ design, dispatch }: PanelProps) {
  const [addKey, setAddKey] = useState(FIRST_GLAZE_KEY);
  const glazes = design.glazes;

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h3 className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-secondary)]">
          Glazes
        </h3>
        <a
          href="https://claude.ai/public/artifacts/e28cca44-8e8d-4fdf-a3f7-d4bf55e5d0de"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[8px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--accent)] hover:underline"
        >
          Glaze reference
        </a>
      </div>

      {glazes.length === 0 && (
        <p className="text-[9px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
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
                <p className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text)] truncate">
                  {g.name}
                </p>
                <p className="text-[8px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)] truncate">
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
              <dl className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-[9px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]">
                <dt>Color</dt>
                <dd className="text-[var(--text)]">{data.color}</dd>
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
            )}

            <Textarea
              placeholder="Glaze notes (application, thickness, layering...)"
              value={g.notes}
              onChange={(e) =>
                dispatch({ type: 'SET_GLAZE_NOTES', index: i, notes: e.target.value })
              }
              rows={2}
              className="text-[9px]"
            />
          </div>
        );
      })}

      <div className="flex gap-1.5">
        <select
          value={addKey}
          onChange={(e) => setAddKey(e.target.value)}
          className="flex-1 min-w-0 px-2 py-1.5 text-[10px] font-[family-name:var(--font-ibm-plex-mono)] bg-[var(--surface)] border border-[var(--border)] rounded-sm text-[var(--text-primary)] outline-none cursor-pointer"
        >
          {GLAZE_CATEGORIES.map((cat) => (
            <optgroup key={cat.label} label={cat.label}>
              {cat.options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <button
          onClick={() => dispatch({ type: 'ADD_GLAZE', glazeKey: addKey })}
          className="shrink-0 px-2 py-1.5 text-[10px] font-[family-name:var(--font-ibm-plex-mono)] bg-[var(--surface)] border border-[var(--border)] rounded-sm text-[var(--text)] hover:border-[var(--accent)] cursor-pointer"
        >
          Add
        </button>
      </div>
    </section>
  );
}
