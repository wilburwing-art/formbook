'use client';

import { useState } from 'react';
import type { PotteryDesign, DesignAction } from '@/lib/geometry/types';
import { FormSelector } from './form-selector';
import { BodyPanel } from './panels/body-panel';
import { RimPanel } from './panels/rim-panel';
import { FootPanel } from './panels/foot-panel';
import { LidPanel } from './panels/lid-panel';
import { HandlePanel } from './panels/handle-panel';
import { SpoutPanel } from './panels/spout-panel';
import { SetPanel } from './panels/set-panel';
import { ClayPanel } from './panels/clay-panel';
import { GlazePanel } from './panels/glaze-panel';
import { FirePanel } from './panels/fire-panel';
import { NotesPanel } from './panels/notes-panel';
import { CompanionPanel } from './panels/companion-panel';
import { InsightsPanel } from './panels/insights-panel';

type PanelTab = 'form' | 'body' | 'rim' | 'foot' | 'lid' | 'handle' | 'spout' | 'set' | 'clay' | 'glaze' | 'fire' | 'companion' | 'insights' | 'publish';

const TABS: { value: PanelTab; label: string }[] = [
  { value: 'form', label: 'Form' },
  { value: 'body', label: 'Body' },
  { value: 'rim', label: 'Rim' },
  { value: 'foot', label: 'Foot' },
  { value: 'lid', label: 'Lid' },
  { value: 'handle', label: 'Handle' },
  { value: 'spout', label: 'Spout' },
  { value: 'companion', label: 'Comp' },
  { value: 'set', label: 'Set' },
  { value: 'clay', label: 'Clay' },
  { value: 'glaze', label: 'Glaze' },
  { value: 'fire', label: 'Fire' },
  { value: 'insights', label: 'Insights' },
  { value: 'publish', label: 'Publish' },
];

interface ParameterPanelProps {
  design: PotteryDesign;
  dispatch: React.Dispatch<DesignAction>;
  className?: string;
}

export function ParameterPanel({ design, dispatch, className = '' }: ParameterPanelProps) {
  const [activeTab, setActiveTab] = useState<PanelTab>('form');

  return (
    <div className={`flex flex-col h-full overflow-hidden ${className}`}>
      <div className="flex flex-wrap gap-1 px-2 py-1.5 border-b border-[var(--border)] bg-[var(--surface)]">
        {TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setActiveTab(tab.value)}
            className={`text-xs px-2 py-1 rounded-sm font-[family-name:var(--font-ibm-plex-mono)] cursor-pointer transition-colors ${
              tab.value === activeTab
                ? 'bg-[var(--ink)] text-[var(--paper)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto p-3">
        <PanelContent tab={activeTab} design={design} dispatch={dispatch} />
      </div>
    </div>
  );
}

function PanelContent({
  tab,
  design,
  dispatch,
}: {
  tab: PanelTab;
  design: PotteryDesign;
  dispatch: React.Dispatch<DesignAction>;
}) {
  switch (tab) {
    case 'form':
      return (
        <FormSelector
          currentProfileKey={design.vessel.profileKey}
          onSelect={(profileKey) => dispatch({ type: 'SET_PROFILE', profileKey })}
        />
      );
    case 'body':
      return <BodyPanel design={design} dispatch={dispatch} />;
    case 'rim':
      return <RimPanel design={design} dispatch={dispatch} />;
    case 'foot':
      return <FootPanel design={design} dispatch={dispatch} />;
    case 'lid':
      return <LidPanel design={design} dispatch={dispatch} />;
    case 'handle':
      return <HandlePanel design={design} dispatch={dispatch} />;
    case 'spout':
      return <SpoutPanel design={design} dispatch={dispatch} />;
    case 'set':
      return <SetPanel design={design} dispatch={dispatch} />;
    case 'companion':
      return <CompanionPanel design={design} dispatch={dispatch} />;
    case 'clay':
      return <ClayPanel design={design} dispatch={dispatch} />;
    case 'glaze':
      return <GlazePanel design={design} dispatch={dispatch} />;
    case 'fire':
      return <FirePanel design={design} dispatch={dispatch} />;
    case 'insights':
      return <InsightsPanel />;
    case 'publish':
      return <NotesPanel design={design} dispatch={dispatch} />;
  }
}
