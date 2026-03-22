'use client';

import { Textarea } from '@/components/ui/textarea';
import type { PotteryDesign, DesignAction } from '@/lib/geometry/types';

interface PanelProps {
  design: PotteryDesign;
  dispatch: React.Dispatch<DesignAction>;
}

export function NotesPanel({ design, dispatch }: PanelProps) {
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
    </section>
  );
}
