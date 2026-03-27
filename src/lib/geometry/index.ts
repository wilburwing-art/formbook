export type {
  Point,
  ProfilePoint,
  DesignMeta,
  VesselComponent,
  FootStyle,
  FootComponent,
  PedestalParams,
  RimConfig,
  LidStyle,
  LidComponent,
  LidParams,
  HandleStyle,
  HandleComponent,
  LoopParams,
  LugParams,
  SpoutStyle,
  SpoutComponent,
  InsertStyle,
  InsertComponent,
  SetMode,
  SetConfig,
  ClayBody,
  PotteryDesign,
  VolumeResult,
  RenderedProfile,
  FootGeometry,
  LidGeometry,
  HandleGeometry,
  SpoutGeometry,
  AssemblyResult,
  ProfileValidationError,
  ProfileValidation,
  IsoParams,
  IsoGeometry,
  IsoPath,
  IsoEllipse,
  DesignAction,
} from './types';

export { PROFILES, VESSEL, validateCustomPoints } from './profiles';
export type { VesselKey, VesselValue, ProfileData } from './profiles';

export { RIM_TYPES, rimGeometry } from './rim-types';
export type { RimTypeDef, RimTypeKey, Side, RimGeometryResult } from './rim-types';

export { CLAY_BODIES } from './clay-bodies';
export type { ClayBodyData } from './clay-bodies';

export { computeVolumes } from './volumes';
export type { VolumeProfile, VolumeOutput } from './volumes';

export { applyInnerFillet, catmullRomResample, genInner, catmullRomPath } from './curves';

export { projectIsometric } from './isometric';
export type { IsoVesselData } from './isometric';

export { composeAssembly, createDefaultDesign, resolveOuterWall } from './assembly';

export { designReducer } from './reducer';
