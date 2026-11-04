/**
 * Custom properties a surface sets to fit a component to its own ground or density (P81-B). Each is read by a
 * component sheet with a fallback, so a surface that sets none sees no change. Set them by these names, so the sheet
 * guard can tell a hook from a name nothing writes.
 */
export const UI_HOOKS = {
  /** The segmented control's track, for a surface whose own ground is `surface` (the builder's panels). */
  segmentedTrack: '--mullion-segmented-track',
  /** The label column of a field whose label sits at the start of its row (`labelPosition="start"`). */
  fieldLabelInlineSize: '--mullion-field-label-inline-size',
} as const;
