# The group row

**2026-11-05.** Reply to `designer-answers-guides-group-2026-11-05.md`. Two sheets:
- `builder-group-row-2026-11-05.png`: a group row at rest and under the pointer, before and after;
- `builder-group-row-states-2026-11-05.png`: a hidden group with the pointer away, and Group options open.

## Built

**The group row has a layer row's four controls:** the eye, the lock, Group options and delete. They're drawn as a row's are, shown on hover and keyboard focus. A hidden group's crossed eye and a locked group's lock always show. All four are neutral and named for the group: "Hide group", "Lock group", "Group options", "Delete group". They hide and lock the group as the selection toolbar does. Space, L and F2 work on a focused group row as on a layer row.

**Ungroup and Rename are in Group options,** in that order, and the row has no Ungroup icon. Rename edits the name in place, and focus goes to the field rather than back to the menu's button.

**Delete takes the group and everything in it,** and one Undo brings it all back. Before, deleting a group's slots left an empty group behind.

**The group row is now drawn by the same code as a layer row,** so the two can't drift apart.

## The count on a selected group

I measured the capture you looked at: the "2" is the muted ink, (157, 180, 191), the same as the group's icon, and not the name's teal, (72, 184, 174). At that size the two run close together. A browser test checks the count's colour on a selected group, so it stays muted.

## Next

The builder is done on my side.
