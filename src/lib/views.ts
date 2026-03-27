// ---------------------------------------------------------------------------
// Shared view type system for the design workspace
// ---------------------------------------------------------------------------

export type ActiveView =
  // Drawing views
  | 'profile'        // was 'elevation'
  | 'section'        // was 'cross-section'
  | 'plan'
  | 'three-quarter'  // was 'isometric'
  | 'surface'
  // Detail views
  | 'rim-detail'
  | 'foot-detail'
  | 'lid-detail'
  | 'handle-detail'
  | 'spout-detail'
  // Tools
  | 'comparative'
  // Export / preview
  | 'composed'
  | 'rendered'
  | 'rib';

export type ViewCategory = 'drawing' | 'detail' | 'tools' | 'export';

export interface ViewOption {
  value: ActiveView;
  label: string;
  category: ViewCategory;
  /** Only shown when assembly has the corresponding geometry */
  conditional?: 'lid' | 'handle' | 'spout';
}

export interface ViewGroup {
  label: string;
  category: ViewCategory;
  views: ViewOption[];
}

export const VIEW_GROUPS: ViewGroup[] = [
  {
    label: 'Drawing',
    category: 'drawing',
    views: [
      { value: 'profile', label: 'Profile', category: 'drawing' },
      { value: 'section', label: 'Section', category: 'drawing' },
      { value: 'plan', label: 'Plan', category: 'drawing' },
      { value: 'three-quarter', label: '3/4', category: 'drawing' },
      { value: 'surface', label: 'Surface', category: 'drawing' },
    ],
  },
  {
    label: 'Detail',
    category: 'detail',
    views: [
      { value: 'rim-detail', label: 'Rim', category: 'detail' },
      { value: 'foot-detail', label: 'Foot', category: 'detail' },
      { value: 'lid-detail', label: 'Lid', category: 'detail', conditional: 'lid' },
      { value: 'handle-detail', label: 'Handle', category: 'detail', conditional: 'handle' },
      { value: 'spout-detail', label: 'Spout', category: 'detail', conditional: 'spout' },
    ],
  },
  {
    label: 'Tools',
    category: 'tools',
    views: [
      { value: 'comparative', label: 'Compare', category: 'tools' },
    ],
  },
  {
    label: 'Export',
    category: 'export',
    views: [
      { value: 'composed', label: 'Composed', category: 'export' },
      { value: 'rendered', label: '3D', category: 'export' },
      { value: 'rib', label: 'Rib', category: 'export' },
    ],
  },
];

/** Detail view values for checking if the active view is a detail subcategory */
export const DETAIL_VIEWS: ActiveView[] = [
  'rim-detail', 'foot-detail', 'lid-detail', 'handle-detail', 'spout-detail',
];

/** Migration map for old view names persisted in session storage */
export const VIEW_MIGRATION: Record<string, ActiveView> = {
  'elevation': 'profile',
  'cross-section': 'section',
  'isometric': 'three-quarter',
};
