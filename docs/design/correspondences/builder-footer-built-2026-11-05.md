# The builder's footer, and Fit's names

**2026-11-05.** The third part of the builder's third batch: the footer and "Fit slots" rows from the builder pass (`designer-builder-pass-2026-11-03.md`, and the rows carried with it). Two sheets:
- `builder-footer-before-after-2026-11-05.png`: the footer, before and after, in the Pro build;
- `builder-menus-before-after-2026-11-05.png`: View, Edit and Options, the properties panel with nothing selected, and the toolbar with two slots selected.

## Built

**The footer is one row.** It had wrapped onto three rows with eleven groups. The breakpoint is at the left, and the hand tool, Fit and the zoom readout are at the right. Snap is still in the footer for now (see the first question).

**View holds the view toggles as checkable items:** the three panels; Show grid, Show rulers, Show measurements and Show slot numbers; and a Guides group with Add vertical guide, Add horizontal guide and Clear guides. A screen reader hears each item as checked or not. They had been plain items with a check drawn in, which said nothing. I named the footer's "Indices" "Show slot numbers", to read like the items beside it.

**Options' workspace choice** is a pair of radio items, since it is one of two.

**The properties panel with nothing selected** gains two groups. **Width** holds Max width and "Use container width", which is disabled while the width is already the container's. **Grid** holds Grid size, which needed a home once Grid became a View item. Both fields have start labels that drag, like the slot's.

**One view fit.** The fit icon by the zoom readout is named "Fit", with the tooltip "Fit (F)". The hand tool is now a toggle with the checked look, wash and edge, and keeps its name, as Preview does.

**Fit … to canvas moves slots, so it left the footer** for Edit and the selection toolbar, named for what it moves:
- "Fit selection to canvas" with slots selected;
- "Fit all slots to canvas" with none;
- "Fit selection to Tablet" (or Mobile, or "Fit all slots to" the breakpoint) when editing those breakpoints.

The history entry takes the same name. It was in the Pro breakpoint switcher, so the free build had no fit at all; now both builds have the canvas versions, and the tablet and mobile versions stay Pro.

**Found on the way: Escape on a header menu could close the builder.** With nothing selected, Escape closes the builder. An Escape that closed a header menu reached that rule whenever focus was still on the menu's button. It happened every time on Edit and Options, and on one try in two on File. Escape now closes the menu and nothing else.

## Two questions

**Snap sensitivity in Options.** You moved Snap and Sensitivity into the Options menu. Snap is a choice of four and fits as radio items. Sensitivity, though, is a 2 to 30px slider, and a menu can only hold menu items; a slider inside one can't be reached properly by keyboard or screen reader. Three ways I can see:
- **presets in the menu,** such as Fine 4px, Normal 8px and Loose 16px, as radio items, which loses the exact value;
- **a field in the properties panel's Canvas view,** beside Grid size, with Snap's four modes in Options, which splits snap across two places;
- **snap stays in the footer,** mode and slider together, now that the footer has room.

Which do you want?

**Align and distribute.** The brief puts Fit "in the Arrange group with align and distribute" in Edit and the toolbar. Align and distribute aren't in either: they're a row of icons in the Layers panel, shown when two or more slots are selected. Fit is in an "Arrange" group in Edit and on the toolbar, as the brief says. Should align and distribute join it there, and leave the Layers panel?

## Next

The Layers rows and the dock tabs by keyboard.
