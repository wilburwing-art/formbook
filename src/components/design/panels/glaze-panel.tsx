'use client';

import { Checkbox } from '@/components/ui/checkbox';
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
  const glaze = design.glaze;
  const enabled = glaze != null;
  const selected = glaze ? GLAZES[glaze.key] : null;

  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-secondary)]">
        Glaze
      </h3>
      <Checkbox
        label="Specify glaze"
        checked={enabled}
        onChange={(checked) =>
          dispatch({ type: 'SET_GLAZE', glazeKey: checked ? FIRST_GLAZE_KEY : null })
        }
      />
      {enabled && (
        <>
          <select
            value={glaze.key}
            onChange={(e) => dispatch({ type: 'SET_GLAZE', glazeKey: e.target.value })}
            className="w-full px-2 py-1.5 text-[10px] font-[family-name:var(--font-ibm-plex-mono)] bg-[var(--surface)] border border-[var(--border)] rounded-sm text-[var(--text-primary)] outline-none cursor-pointer"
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
          {selected && (
            <>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] mt-1">
                <dt>Brand</dt>
                <dd className="text-[var(--text)]">{selected.brand}{selected.series ? ` / ${selected.series}` : ''}</dd>
                <dt>Cone</dt>
                <dd className="text-[var(--text)]">{selected.cone}</dd>
                <dt>Atmosphere</dt>
                <dd className="text-[var(--text)]">{selected.atmosphere}</dd>
                <dt>Surface</dt>
                <dd className="text-[var(--text)]">{selected.surface}</dd>
                <dt>Color</dt>
                <dd className="text-[var(--text)]">{selected.color}</dd>
                {selected.foodSafe && (
                  <>
                    <dt>Food safe</dt>
                    <dd className="text-[var(--text)]">{selected.foodSafe}</dd>
                  </>
                )}
              </dl>
              {selected.application && (
                <div className="flex flex-col gap-0.5">
                  <span className="text-[9px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] uppercase">
                    Application
                  </span>
                  <p className="text-[9px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)] leading-relaxed">
                    {selected.application}
                  </p>
                </div>
              )}
              {selected.layering && (
                <div className="flex flex-col gap-0.5">
                  <span className="text-[9px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] uppercase">
                    Layering
                  </span>
                  <p className="text-[9px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)] leading-relaxed">
                    {selected.layering}
                  </p>
                </div>
              )}
              {selected.studioNotes && (
                <div className="flex flex-col gap-0.5">
                  <span className="text-[9px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] uppercase">
                    Studio notes
                  </span>
                  <p className="text-[9px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)] leading-relaxed">
                    {selected.studioNotes}
                  </p>
                </div>
              )}
              {selected.recipeSource && (
                <div className="flex flex-col gap-0.5">
                  <span className="text-[9px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)] uppercase">
                    Recipe source
                  </span>
                  <p className="text-[9px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)] leading-relaxed">
                    {selected.recipeSource}
                  </p>
                </div>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
