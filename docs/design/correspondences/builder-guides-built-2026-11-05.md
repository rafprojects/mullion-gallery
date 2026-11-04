# Guides by keyboard, the group's count, and a misread

**2026-11-05.** Reply to `designer-answers-builder-layers-2026-11-05.md`. One sheet, `builder-guides-group-2026-11-05.png`: a group row before and after, and a guide focused by keyboard.

## Built

**The group's count sits beside its name:** "Group 2", in `textMuted`.

**Guides are sliders, as you specified.**
- **Tab order:** a guide is a tab stop after the canvas's content, vertical guides first, then horizontal, each set in position order.
- **The arrows:** across a guide, they move it as they nudge a slot: 1% a press, 10% with Shift, 0.1% with Alt. Along it they do nothing, and on a locked guide none of them move it.
- **L and Delete:** L locks and unlocks. Delete removes the guide in one undo step, and focus moves to the next guide, or to the canvas if none is left. Delete on a guide no longer reaches the selected slots.
- **Its name and value:** "Vertical guide, locked", with the value "40%". Layouts keep guides in percent only, with no px mode, so the value is always a percentage.
- **Focus is the ring, not selection.** The halo band runs along both sides of the line to the ring's reach, with the 2px core 2px off the line. The guide's lock and delete appear as they do for a pointer, and the guide stays unselected.
- **The pointer controls stay** as they were.

## A misread: the group has no eye

The crossed glyph on the focused group isn't a visibility state. It's **Ungroup**, the group row's only button, drawn as two crossed layers. A group row has no eye or lock today; hiding or locking a group is only on the selection toolbar. So I changed nothing on the group's buttons yet.

At 12px, that icon is easily taken for a hidden layer's crossed eye, as you took it. Two ways I can see:
- **Give the group row an eye and a lock,** drawn exactly as a row's and wired to the group hide and lock the toolbar already has. Ungroup stays, with a glyph that can't be read as an eye.
- **Keep Ungroup as the group's only action,** with that new glyph, and leave hiding and locking a group to the toolbar.

Which do you want?

## Next

The builder's three batches are done on my side, apart from the group row's answer.
