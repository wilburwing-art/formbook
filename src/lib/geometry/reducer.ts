// ---------------------------------------------------------------------------
// Formbook — Design state reducer
// ---------------------------------------------------------------------------

import type { PotteryDesign, DesignAction, SetConfig, CompanionComponent } from './types';
import { PROFILES, hashProfileOuter } from './profiles';
import { CLAY_BODIES } from './clay-bodies';
import { GLAZES } from './glazes';
import { FIRING_SCHEDULES } from './firing-schedules';
import { createDefaultDesign } from './assembly';

function now(): string {
  return new Date().toISOString();
}

export function designReducer(
  state: PotteryDesign,
  action: DesignAction,
): PotteryDesign {
  switch (action.type) {
    case 'SET_PROFILE': {
      const profile = PROFILES[action.profileKey];
      if (!profile) return state;

      const maxOuterHeight = profile.outer[profile.outer.length - 1][1];
      const heightMm =
        maxOuterHeight + profile.foot.height + profile.floor.thickness;

      // Seed customPoints from the profile's outer wall so the curve editor
      // works for every profile, not just 'custom'.
      const customPoints = profile.outer.map(
        (p): { x: number; y: number } => ({ x: p[0], y: p[1] }),
      );

      return {
        ...state,
        vessel: {
          ...state.vessel,
          profileKey: action.profileKey,
          profileHash: hashProfileOuter(profile.outer),
          customPoints,
          rimDiameterMm: profile.rimDiameter,
          wallThicknessMm: profile.wallThickness,
          floorThicknessMm: profile.floor.thickness,
          interiorDepthMm: profile.interiorDepth,
          baseDiameterMm: profile.foot.outerRadius * 2,
          heightMm,
        },
        foot: {
          ...state.foot,
          heightMm: profile.foot.height,
          diameterMm: profile.foot.outerRadius * 2,
          innerDiameterMm: profile.foot.innerRadius * 2,
          drainFlangeMm: profile.foot.drainFlangeMm,
        },
        rim: {
          ...state.rim,
          lipHeightMm: profile.rimLip.height,
          overHangMm: profile.rimLip.overhang,
        },
        meta: { ...state.meta, updatedAt: now() },
      };
    }

    case 'SET_BODY':
      return {
        ...state,
        vessel: { ...state.vessel, ...action.patch },
        meta: { ...state.meta, updatedAt: now() },
      };

    case 'SET_RIM':
      return {
        ...state,
        rim: { ...state.rim, ...action.patch },
        meta: { ...state.meta, updatedAt: now() },
      };

    case 'SET_FOOT':
      return {
        ...state,
        foot: { ...state.foot, ...action.patch },
        meta: { ...state.meta, updatedAt: now() },
      };

    case 'SET_LID':
      return {
        ...state,
        lid: action.lid ?? undefined,
        meta: { ...state.meta, updatedAt: now() },
      };

    case 'SET_HANDLE':
      return {
        ...state,
        handle: action.handle ?? undefined,
        meta: { ...state.meta, updatedAt: now() },
      };

    case 'SET_SPOUT':
      return {
        ...state,
        spout: action.spout ?? undefined,
        meta: { ...state.meta, updatedAt: now() },
      };

    case 'SET_INSERT':
      return {
        ...state,
        insert: action.insert ?? undefined,
        meta: { ...state.meta, updatedAt: now() },
      };

    case 'SET_CONFIG': {
      const defaults: SetConfig = {
        mode: 'nesting',
        count: 2,
        nestingGapMm: 5,
        stackingLedgeMm: 3,
      };
      return {
        ...state,
        setConfig: { ...(state.setConfig ?? defaults), ...action.patch },
        meta: { ...state.meta, updatedAt: now() },
      };
    }

    case 'SET_CLAY': {
      if (action.clayKey === 'custom') {
        // Switching to custom — preserve any existing custom values
        return {
          ...state,
          clayBody: {
            ...state.clayBody,
            key: 'custom',
          },
          meta: { ...state.meta, updatedAt: now() },
        };
      }
      const clay = CLAY_BODIES[action.clayKey];
      if (!clay) return state;

      return {
        ...state,
        clayBody: {
          key: action.clayKey,
          name: clay.name,
          shrinkage: clay.shrinkage / 100,
          density: clay.density,
          firingTempC: 0,
          description: clay.desc,
        },
        meta: { ...state.meta, updatedAt: now() },
      };
    }

    case 'SET_CLAY_CUSTOM': {
      return {
        ...state,
        clayBody: {
          ...state.clayBody,
          ...action.patch,
          key: 'custom',
        },
        meta: { ...state.meta, updatedAt: now() },
      };
    }

    case 'SET_NOTES':
      return {
        ...state,
        firingNotes: action.notes,
        meta: { ...state.meta, updatedAt: now() },
      };

    case 'SET_NAME':
      return {
        ...state,
        meta: { ...state.meta, name: action.name, updatedAt: now() },
      };

    case 'SET_INSPIRATION_URL':
      return {
        ...state,
        inspirationUrl: action.url || undefined,
        meta: { ...state.meta, updatedAt: now() },
      };

    case 'SET_FIRED_PHOTO_URL':
      return {
        ...state,
        firedPhotoUrl: action.url || undefined,
        meta: { ...state.meta, updatedAt: now() },
      };

    case 'ADD_FIRED_PHOTO': {
      const photos = [...(state.firedPhotos ?? []), action.path];
      return {
        ...state,
        firedPhotos: photos,
        firedPhotoUrl: state.firedPhotoUrl ?? action.path,
        meta: { ...state.meta, updatedAt: now() },
      };
    }

    case 'REMOVE_FIRED_PHOTO': {
      const photos = [...(state.firedPhotos ?? [])];
      photos.splice(action.index, 1);
      return {
        ...state,
        firedPhotos: photos.length > 0 ? photos : undefined,
        firedPhotoUrl: photos[0] ?? undefined,
        meta: { ...state.meta, updatedAt: now() },
      };
    }

    case 'ADD_INSPO_PHOTO': {
      const photos = [...(state.inspoPhotos ?? []), action.path];
      return {
        ...state,
        inspoPhotos: photos,
        meta: { ...state.meta, updatedAt: now() },
      };
    }

    case 'REMOVE_INSPO_PHOTO': {
      const photos = [...(state.inspoPhotos ?? [])];
      photos.splice(action.index, 1);
      return {
        ...state,
        inspoPhotos: photos.length > 0 ? photos : undefined,
        meta: { ...state.meta, updatedAt: now() },
      };
    }

    case 'ADD_COMPANION': {
      const companions = [...(state.companions ?? []), action.companion];
      return {
        ...state,
        companions,
        meta: { ...state.meta, updatedAt: now() },
      };
    }

    case 'REMOVE_COMPANION': {
      const companions = (state.companions ?? []).filter((_, i) => i !== action.index);
      return {
        ...state,
        companions: companions.length > 0 ? companions : undefined,
        meta: { ...state.meta, updatedAt: now() },
      };
    }

    case 'SET_COMPANION': {
      const companions = [...(state.companions ?? [])];
      if (action.index >= 0 && action.index < companions.length) {
        companions[action.index] = { ...companions[action.index], ...action.patch } as CompanionComponent;
      }
      return {
        ...state,
        companions,
        meta: { ...state.meta, updatedAt: now() },
      };
    }

    case 'SET_PERFORATIONS':
      return {
        ...state,
        vessel: {
          ...state.vessel,
          perforations: action.perforations ?? undefined,
        },
        meta: { ...state.meta, updatedAt: now() },
      };

    case 'ADD_GLAZE': {
      const glaze = GLAZES[action.glazeKey];
      if (!glaze) return state;
      return {
        ...state,
        glazes: [
          ...state.glazes,
          {
            key: action.glazeKey,
            name: glaze.name,
            brand: glaze.brand,
            cone: glaze.cone,
            surface: glaze.surface,
            color: glaze.color,
            notes: '',
          },
        ],
        meta: { ...state.meta, updatedAt: now() },
      };
    }

    case 'REMOVE_GLAZE': {
      if (action.index < 0 || action.index >= state.glazes.length) return state;
      const glazes = state.glazes.filter((_, i) => i !== action.index);
      return {
        ...state,
        glazes,
        meta: { ...state.meta, updatedAt: now() },
      };
    }

    case 'SET_GLAZE_NOTES': {
      if (action.index < 0 || action.index >= state.glazes.length) return state;
      const glazes = state.glazes.map((g, i) =>
        i === action.index ? { ...g, notes: action.notes } : g,
      );
      return {
        ...state,
        glazes,
        meta: { ...state.meta, updatedAt: now() },
      };
    }

    case 'REORDER_GLAZES': {
      const { from, to } = action;
      if (
        from < 0 || from >= state.glazes.length ||
        to < 0 || to >= state.glazes.length ||
        from === to
      ) return state;
      const glazes = [...state.glazes];
      const [moved] = glazes.splice(from, 1);
      glazes.splice(to, 0, moved);
      return {
        ...state,
        glazes,
        meta: { ...state.meta, updatedAt: now() },
      };
    }

    case 'SET_FIRING_SCHEDULE': {
      if (action.scheduleKey == null) {
        return {
          ...state,
          firingSchedule: undefined,
          meta: { ...state.meta, updatedAt: now() },
        };
      }
      const schedule = FIRING_SCHEDULES[action.scheduleKey];
      if (!schedule) return state;
      return {
        ...state,
        firingSchedule: {
          key: action.scheduleKey,
          name: schedule.name,
          category: schedule.category,
          cone: schedule.cone,
          peakTempF: schedule.peakTempF,
          approxDurationHours: schedule.approxDurationHours,
        },
        meta: { ...state.meta, updatedAt: now() },
      };
    }

    case 'SET_FORKED_FROM':
      return {
        ...state,
        forkedFrom: action.id,
        meta: { ...state.meta, updatedAt: now() },
      };

    case 'LOAD_ENTRY': {
      const { id: _cleared, ...rest } = action.design;
      return { ...rest, id: undefined };
    }

    case 'SET_ENTRY_ID':
      return { ...state, id: action.id };

    case 'SET_LIFECYCLE_STAGE': {
      const event = {
        stage: action.stage,
        timestamp: now(),
        ...(action.notes ? { notes: action.notes } : {}),
      };
      return {
        ...state,
        lifecycleStage: action.stage,
        lifecycleHistory: [...(state.lifecycleHistory ?? []), event],
        meta: { ...state.meta, updatedAt: now() },
      };
    }

    case 'ADD_TAG': {
      const existing = state.tags ?? [];
      if (existing.includes(action.tag)) return state;
      return {
        ...state,
        tags: [...existing, action.tag],
        meta: { ...state.meta, updatedAt: now() },
      };
    }

    case 'REMOVE_TAG':
      return {
        ...state,
        tags: (state.tags ?? []).filter((t) => t !== action.tag),
        meta: { ...state.meta, updatedAt: now() },
      };

    case 'RESET':
      return createDefaultDesign();
  }
}
