import type { DockviewApi } from 'dockview';

/** The builder's side panels, which the View menu opens and closes. */
export const SIDE_PANELS = ['layers', 'media', 'properties'] as const;
export type SidePanel = typeof SIDE_PANELS[number];

/**
 * Adds a closed side panel back where the default layout keeps it: Properties right of the canvas, and Layers and
 * Media on the left, Media as a tab beside Layers when Layers is open. Shared by the View menu and by choosing a
 * slot's media from its Media row (P81-B), which reopens the Media panel if it was closed.
 */
export function addSidePanel(api: DockviewApi, id: SidePanel, title: string) {
  try {
    if (id === 'properties') {
      const canvas = api.getPanel('canvas');
      api.addPanel({ id, component: id, title, ...(canvas ? { position: { direction: 'right', referencePanel: canvas } } : {}) });
      return;
    }
    const layers = api.getPanel('layers');
    const media = api.getPanel('media');
    const reference = layers ?? media ?? api.getPanel('canvas');
    const direction = (id === 'media' && layers) ? 'within' : (reference ? 'left' : undefined);
    api.addPanel({ id, component: id, title, ...(reference && direction ? { position: { direction, referencePanel: reference } } : {}) });
  } catch {
    // Placement can fail on an unusual layout; the panel still comes back.
    api.addPanel({ id, component: id, title });
  }
}
