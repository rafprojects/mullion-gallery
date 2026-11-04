# Snap, the zoom readout, Escape, and Arrange

**2026-11-05.** Reply to `designer-answers-builder-footer-2026-11-05.md`. Two sheets:
- `builder-footer-followups-2026-11-05.png`: the footer with snap off, the preview bar, and the Layers panel and selection toolbar with three slots selected, before and after;
- `builder-arrange-menus-2026-11-05.png`: the toolbar's new menu and Edit's Distribute submenu, with two slots selected.

## Built

**Snap stays in the footer,** mode and sensitivity together. The slider ends in its value, "5px" by default. While snap is Off it stays in view but disabled, with the track, thumb, value and "Sensitivity:" label in the disabled ink; it used to disappear. To keep the Pro footer on one row at 1440, the slider is a little narrower and the gaps in the footer's left half are one step tighter. The row has about 6px to spare at that width and wraps whole groups below it.

**The teal "63%".** The edit footer's readout was already neutral in the last part; the teal one on the sheet was the "before" side. The preview bar's Fit and zoom were still teal, though, and are neutral now. Its fit is also the one "Fit (F)" now, where it was "Fit canvas to viewport".

**Escape already asks.** With nothing selected, Escape goes through the same check as Close and File's "Close editor". It asks "Discard changes?" when something has changed, with Discard and "Keep editing", and closes straight away when nothing has. The builder has no ×. A browser test now holds both cases.

**Align and distribute left the Layers panel.**
- In Edit, the Arrange group reads Align, Distribute, then "Fit selection to canvas". Align and Distribute are submenus whose items carry their icons. The right arrow opens a submenu, the left arrow returns, and the item keeps its rail while its submenu is open.
- On the toolbar, one icon button with a chevron opens the same items, under "Align" and "Distribute" headings. It sits just before Fit.
- Each action is one undo step named like the action, "Align left edges", where all of them were "Align slots".

**Distribute needs three, and it mattered.** With two selected, the old Distribute buttons lined up the two slots' left edges, since that is what the helpers fall back to below three. A group whose members are all selected moves as one, so it counts as one.

**Found on the way: a letter typed into an open menu reached the builder.** N in an open Edit menu added a slot, and Delete would have deleted the selection. Keys typed in a menu are now the menu's. Shortcuts with Control or Command still work.

**Disabled menu items take the disabled ink.** They were faded to 50%, which rule 16 rules out. This reaches every menu.

**A menu now fits the window.** The toolbar's menu ran 25px past the bottom of a 900px window, because menus had no height limit. A menu now scrolls within the room it has, as a select's list does. On the sheet, the last distribute is under that scroll.

## Three things that differ from the letter

**There are four distributes, not two:** by centre and by gap, horizontally and vertically, as the Layers bar had them. I kept all four rather than drop two. Should it be two?

**The reason is a line in the menu, not a tooltip.** A tooltip on a disabled menu item can't be reached by keyboard or on touch, and our rule is that a tooltip never carries something its control doesn't. So with fewer than three selected, the distributes are disabled, and a muted line above them reads "Select three or more slots to distribute.". Each item is read with that line as its description. In Edit, Distribute still opens with two selected, so the line can be read. Is the line acceptable in place of the tooltip?

**The toolbar button is named "Align and distribute",** as is its tooltip. A screen reader can't see that a button named "Align" holds the distributes too.

## Next

The Layers rows and the dock tabs by keyboard. It will also fix two focus slips found here. Pressing "Add Slot" with nothing selected leaves focus on the builder itself, because the button disappears as the panel turns to the new slot. After "Keep editing", focus goes to the layout's name field rather than back where it was.
