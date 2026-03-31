'use client';

import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { FABRICATION_PRESETS } from '@/lib/export/rib-tool';

interface ExportBarProps {
  onSave: () => Promise<void>;
  onExportSvg: () => Promise<void>;
  onExportPng: () => Promise<void>;
  onExportRib: (presetId: string) => void;
  onExportSTL: () => void;
  onPrint: () => void;
  isSaving: boolean;
  hasUnsavedChanges: boolean;
  isAuthenticated: boolean;
  saveError: string | null;
  isPublic?: boolean;
  onTogglePublic?: () => Promise<void>;
  hasSavedEntry?: boolean;
  className?: string;
}

export function ExportBar({
  onSave,
  onExportSvg,
  onExportPng,
  onExportRib,
  onExportSTL,
  onPrint,
  isSaving,
  hasUnsavedChanges,
  isAuthenticated,
  saveError,
  isPublic = false,
  onTogglePublic,
  hasSavedEntry = false,
  className = '',
}: ExportBarProps) {
  const [exportError, setExportError] = useState<string | null>(null);
  const [ribOpen, setRibOpen] = useState(false);
  const [ribPreset, setRibPreset] = useState(FABRICATION_PRESETS[0].id);
  const ribRef = useRef<HTMLDivElement>(null);

  const handleExportPng = async () => {
    try {
      setExportError(null);
      await onExportPng();
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Export failed';
      setExportError(msg);
      setTimeout(() => setExportError(null), 5000);
    }
  };

  const handleExportSvg = async () => {
    try {
      setExportError(null);
      await onExportSvg();
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Export failed';
      setExportError(msg);
      setTimeout(() => setExportError(null), 5000);
    }
  };

  const saveLabel = isAuthenticated
    ? (isSaving ? 'Saving...' : 'Save')
    : 'Sign in to save';

  const displayError = saveError || exportError;

  return (
    <div className={`px-3 py-2 border-t border-[var(--border)] ${className}`} data-print-hide>
      <div className="flex flex-wrap gap-2 items-center">
        <Button
          variant="primary"
          size="sm"
          onClick={onSave}
          disabled={isSaving}
        >
          {saveLabel}
          {isAuthenticated && hasUnsavedChanges && !isSaving && (
            <span className="ml-1 text-[var(--accent)]">*</span>
          )}
        </Button>
        <Button size="sm" onClick={handleExportSvg}>
          Export Page
        </Button>
        <Button size="sm" onClick={handleExportPng}>
          Screenshot
        </Button>
        <div className="relative" ref={ribRef}>
          <Button size="sm" onClick={() => setRibOpen((o) => !o)}>
            Rib Tool
          </Button>
          {ribOpen && (
            <div className="absolute bottom-full left-0 mb-1 p-2 bg-[var(--surface)] border border-[var(--border)] rounded-sm shadow-md z-50 min-w-[220px]">
              <select
                value={ribPreset}
                onChange={(e) => setRibPreset(e.target.value)}
                className="w-full px-2 py-1.5 text-[13px] font-[family-name:var(--font-ibm-plex-mono)] bg-[var(--surface)] border border-[var(--border)] rounded-sm text-[var(--text-primary)] outline-none cursor-pointer mb-2"
              >
                {FABRICATION_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
              <Button
                size="sm"
                variant="primary"
                onClick={() => {
                  onExportRib(ribPreset);
                  setRibOpen(false);
                }}
                className="w-full"
              >
                Download
              </Button>
            </div>
          )}
        </div>
        <Button size="sm" onClick={onExportSTL}>
          STL
        </Button>
        <Button size="sm" variant="ghost" onClick={onPrint}>
          Print
        </Button>
        {isAuthenticated && hasSavedEntry && onTogglePublic && (
          <button
            onClick={onTogglePublic}
            className={`text-[13px] px-2.5 py-1.5 rounded-sm font-[family-name:var(--font-ibm-plex-mono)] cursor-pointer border transition-colors ${
              isPublic
                ? 'bg-[var(--ink)] text-[var(--paper)] border-[var(--ink)]'
                : 'text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--ink)]'
            }`}
          >
            {isPublic ? 'Public' : 'Make public'}
          </button>
        )}
      </div>
      {displayError && (
        <p className="mt-1 text-[13px] font-[family-name:var(--font-ibm-plex-mono)] text-red-600 dark:text-red-400">
          {displayError}
        </p>
      )}
    </div>
  );
}
