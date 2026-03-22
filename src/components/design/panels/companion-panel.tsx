'use client';

import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { PROFILES } from '@/lib/geometry/profiles';
import type { PotteryDesign, DesignAction, CompanionJoinStyle } from '@/lib/geometry/types';

interface PanelProps {
  design: PotteryDesign;
  dispatch: React.Dispatch<DesignAction>;
}

const PROFILE_KEYS = Object.keys(PROFILES);

const JOIN_STYLES: { value: CompanionJoinStyle; label: string }[] = [
  { value: 'neck', label: 'Neck' },
  { value: 'shoulder', label: 'Shoulder' },
  { value: 'step', label: 'Step' },
];

export function CompanionPanel({ design, dispatch }: PanelProps) {
  const companions = design.companions ?? [];

  function addCompanion() {
    dispatch({
      type: 'ADD_COMPANION',
      companion: {
        profileKey: 'cereal',
        heightMm: 60,
        rimDiameterMm: 40,
        baseDiameterMm: 30,
        joinHeightNorm: 0.7,
        joinStyle: 'neck',
      },
    });
  }

  function removeCompanion(index: number) {
    dispatch({ type: 'REMOVE_COMPANION', index });
  }

  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] uppercase text-[var(--text-secondary)]">
        Companions
      </h3>

      {companions.length === 0 && (
        <p className="text-[10px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)]">
          No companions. Add one to create a compound form (e.g. bottle neck).
        </p>
      )}

      {companions.map((companion, i) => (
        <div
          key={i}
          className="flex flex-col gap-2 p-2 border border-[var(--border)] rounded-sm"
        >
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]">
              Companion {i + 1}
            </span>
            <button
              onClick={() => removeCompanion(i)}
              className="text-[9px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
            >
              Remove
            </button>
          </div>

          <label className="flex flex-col gap-0.5">
            <span className="text-[9px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]">
              Profile
            </span>
            <select
              value={companion.profileKey}
              onChange={(e) =>
                dispatch({ type: 'SET_COMPANION', index: i, patch: { profileKey: e.target.value } })
              }
              className="text-xs font-[family-name:var(--font-ibm-plex-mono)] px-1.5 py-1 bg-[var(--surface)] border border-[var(--border)] rounded-sm text-[var(--text)]"
            >
              {PROFILE_KEYS.map((key) => (
                <option key={key} value={key}>
                  {key}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-0.5">
            <span className="text-[9px] font-[family-name:var(--font-ibm-plex-mono)] text-[var(--text-secondary)]">
              Join style
            </span>
            <div className="flex gap-1">
              {JOIN_STYLES.map((js) => (
                <button
                  key={js.value}
                  onClick={() =>
                    dispatch({ type: 'SET_COMPANION', index: i, patch: { joinStyle: js.value } })
                  }
                  className={`text-[9px] px-1.5 py-0.5 rounded-sm font-[family-name:var(--font-ibm-plex-mono)] cursor-pointer transition-colors ${
                    companion.joinStyle === js.value
                      ? 'bg-[var(--ink)] text-[var(--paper)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                  }`}
                >
                  {js.label}
                </button>
              ))}
            </div>
          </label>

          <Slider
            label="Join height"
            value={companion.joinHeightNorm}
            min={0.3}
            max={0.95}
            step={0.01}
            onChange={(v) =>
              dispatch({ type: 'SET_COMPANION', index: i, patch: { joinHeightNorm: v } })
            }
          />
          <Slider
            label="Height"
            value={companion.heightMm}
            min={10}
            max={150}
            onChange={(v) =>
              dispatch({ type: 'SET_COMPANION', index: i, patch: { heightMm: v } })
            }
          />
          <Slider
            label="Rim diameter"
            value={companion.rimDiameterMm}
            min={10}
            max={150}
            onChange={(v) =>
              dispatch({ type: 'SET_COMPANION', index: i, patch: { rimDiameterMm: v } })
            }
          />
          <Slider
            label="Base diameter"
            value={companion.baseDiameterMm}
            min={10}
            max={150}
            onChange={(v) =>
              dispatch({ type: 'SET_COMPANION', index: i, patch: { baseDiameterMm: v } })
            }
          />
        </div>
      ))}

      <Button size="sm" onClick={addCompanion}>
        Add companion
      </Button>
    </section>
  );
}
