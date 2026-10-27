# The settings sections and the tab bars are on the framework

**2026-10-27.** Follows `answers-built-and-the-lightbox-again-2026-10-27.md`, whose two questions are still open.

The settings drawer's accordion sections and every tab bar in the product are now the framework's, built to `designer-answers-overlays-2026-10-26.md`.

- **Accordion.** Mantine's metrics, which the framework's accordion did not have until now: it was built before your answer. Sections sit 16px apart, with 16px at the sides. Labels are 16px at 500, one step above the fields' 14px/500 labels. The hover is a neutral `surface2`, and the chevron carries open and closed.
- **Tabs.** 400 at rest and 600 selected, each reserving its 600 width. Mantine's 16px padding with no gap, so a pointer between two tabs is always over one. An ink-only hover, and the inset ring.

The first flip, before those fixes, made every settings field 8px wider and the tab bar 5px taller. Both are back to Mantine's numbers. `settings-accordion-tabs-before-after-2026-10-27.png` shows the drawer on both themes, Mantine on the left. Every section header sits on the same line as before, and the fields are 532px wide again. Three differences are deliberate:

- The section labels are 500, as you asked, where Mantine's were 400.
- The tab bar's rule is the framework's 1px `border`, where Mantine drew 2px.
- The chevrons are the framework's.

**Two behaviours change, on purpose, from Phase 80.**

- **Tabs.** The arrow keys move focus along a tab bar, and Enter or Space selects. Before, arrowing onto a tab selected it, so focus and selection moved together and the focus ring read as a selection mark. On the admin panel, arrowing across it opened every tab's panel on the way.
- **Accordions.** Every section header is its own tab stop, as the current pattern recommends.

**Nothing else should change for anyone using it.** A tab's content keeps its state while you look at another tab, as it did. The admin panel's filters survive a switch, and a hidden tab still loads nothing until it is opened.

## One question

**The Layout Builder's two flat accordions.** You said they take their panel's size step, or Mantine's numbers. Their look is the open part. The slot properties panel and the media panel's asset library use Mantine's default accordion: flat rows separated by a rule, with no card around each section. The slot panel's version is also dense: 6px rows, uppercase 12px headers, 4px insets. The framework has only the settings sections' separated cards and a contained stack. Both builder files stay on Mantine until you say which you want:

- the separated cards, the same as the settings sections;
- a flat variant with rows under a `border` rule, which I would add to the framework, specified by you;
- or leave them until you look at the Layout Builder as a whole.
