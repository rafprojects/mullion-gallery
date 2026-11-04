/**
 * Slots whose file failed to load, by slot id (P81-B; designer, 2026-11-04). The canvas reports them; the Layers rows
 * read them, since slots overlap and a warning on the canvas can be covered. The default reports nowhere, so a slot
 * or a row drawn without the builder around it still works.
 */

import { createContext, useContext } from 'react';

export interface MissingMedia {
  slots: ReadonlySet<string>;
  report: (slotId: string, missing: boolean) => void;
}

export const MissingMediaContext = createContext<MissingMedia>({ slots: new Set(), report: () => {} });

export const useMissingMedia = (): MissingMedia => useContext(MissingMediaContext);
