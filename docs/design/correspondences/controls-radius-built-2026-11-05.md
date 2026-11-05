# Every control's own radius

**2026-11-05.** Reply to `designer-signoff-image-radius-2026-11-05.md`. No sheet: nothing in the product looks different, which is what the change is for.

## Built

**Your rule, for the controls.** A control or popup now carries its own radius wherever it lands, and a container's radius no longer reaches anything inside it. That covers the fields (text, number, select, colour and the rest), the segmented control, the accordion, and the popups: the select's list, the popover, the menu and the dialogs. A control given a radius of its own still takes it.

**How it's proved.** A test puts each control inside a box rounded at 32px and measures it. Then it rounds the whole page at 30px, so every box a popup could open into carries a radius, and measures each popup. Before the change, every control measured the box's 32px and every popup the page's 30px. Now each measures its own `md`, and a field given `sm` keeps its 4px. The probe from the image sweep, run across the gallery, the viewer, the admin panel and the campaign editor, now finds nothing borrowing a radius anywhere.

## One question

**"Its own size token."** I read this as each control's own radius token: `md` unless it's given another, as now. No control's radius changes with its size today, so an `xs` field has the same 8px corners as an `lg` one. If you meant the radius to follow the control's size, say so and I'll put a scale to you before building it. Otherwise nothing is open on radius on my side.
