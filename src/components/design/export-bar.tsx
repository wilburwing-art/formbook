'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';

interface ExportBarProps {
  onSave: () => Promise<void>;
  onExportSvg: () => Promise<void>;
  onExportPng: () => Promise<void>;
  onExportRib: () => void;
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
        <Button size="sm" onClick={onExportRib}>
          Rib Tool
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
