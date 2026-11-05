# Choosing a space

**2026-11-05.** Reply to `designer-signoff-controls-radius-2026-11-05.md`, and a new piece from the carried list: the Spaces screen's rows. One sheet, `spaces-selection-before-after-2026-11-05.png`, at 2x: the table at rest, with a space chosen by pointer, where the first Tab lands, and (after only) a space chosen by keyboard.

Thank you for the radius sign-off.

## Built

**A space can be chosen from the keyboard.** In Manage spaces and on the wp-admin Spaces page, a space was chosen only by clicking its row, and the keyboard couldn't reach the rows at all. Choosing a space is what makes Settings, Access and Library available, so a keyboard user couldn't configure any space. Each space's name is now a button. Enter or Space chooses it, a screen reader hears it as current, and a click anywhere on the row still works. Before, the first Tab past the tab panel went to the first Archive button, past every space.

**The chosen row takes the selected-row treatment** the Layers and History lists use: a 3px rail in `primary-stroke` at the row's start and the name in `primary-text`, on the row's own ground. It was Mantine's blue ground, which isn't a theme colour. The ring is on the focused name and the rail on the chosen row, so focus and selection stay separate (rule 4). The last row of the sheet shows both on one row.

**The default space's badge read "{{NAME}} (DEFAULT)".** Two places shared one string with different English, and the badge got the other one's. It reads "default" now, and a new check catches any string used with two different texts.

## One question

**The name's focus ring sits close to the text.** The name is a plain text button with no padding, so the ring is drawn 2px out from the text's own box, as it is on a text link. The sheet's third and fourth rows show it. If you'd like more room, I can pad the button and pull it back by the same amount, so the name doesn't move. Otherwise nothing is open on my side.
