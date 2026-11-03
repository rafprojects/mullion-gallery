import { Badge, Button, Menu, VisuallyHidden } from '@/ui';
import { IconChevronDown } from '@tabler/icons-react';
import i18n from 'i18next';

/** Minimal structural shape of a gallery space the switcher needs.
 *  The app's `PageSpace` (which also has `id`/`slug`) is assignable to this. */
export interface SpaceSwitcherSpace {
  instanceId: string;
  name: string;
}

interface SpaceSwitcherProps {
  /** The currently targeted space. */
  activeInstanceId: string;
  /** Called when the user picks a different space. */
  onSelect: (instanceId: string) => void;
  /** All gallery spaces on the page. Injected by the host (the WP global read
   *  via `usePageSpaces` lives app-side); defaults to empty (single-space). */
  pageSpaces?: SpaceSwitcherSpace[] | undefined;
  /** Inside another menu: the spaces become a group in it, which its arrow keys reach. */
  inMenu?: boolean | undefined;
}

/** Space-context badge shown in all AuthBar variants.
 *  Single-space: non-interactive label.
 *  Multi-space: a choice of which space the Admin Panel/Settings buttons target. */
export function SpaceSwitcher({ activeInstanceId, onSelect, pageSpaces = [], inMenu = false }: SpaceSwitcherProps) {
  const active = pageSpaces.find((s) => s.instanceId === activeInstanceId);
  const label = active?.name ?? activeInstanceId;

  // [P81-B] A name, so the neutral badge (designer, 2026-10-26): the hashed space colour was never the user's.
  // A menu holds the group only when there is a choice to make (designer, 2026-11-03).
  if (pageSpaces.length <= 1) {
    return inMenu ? null : <Badge tone="default" variant="light" size="sm">{label}</Badge>;
  }

  // [P81-B] "Space", not "Target space" (designer, 2026-11-03): "target" is our word, and the check says the rest.
  const heading = i18n.t('auth_space', 'Space');

  // [P81-B] Radio items, so the chosen space is announced as checked. In another menu they stay
  // open for the check to move; in the switcher's own menu a choice closes it, as Mantine's did.
  const choices = (
    <Menu.RadioGroup label={heading} value={activeInstanceId} onChange={onSelect}>
      {pageSpaces.map((space) => (
        <Menu.RadioItem key={space.instanceId} value={space.instanceId} closeOnClick={!inMenu}>
          {space.name}
        </Menu.RadioItem>
      ))}
    </Menu.RadioGroup>
  );
  if (inMenu) return choices;

  // [P81-B] A control is a button, not a badge: a badge takes no focus ring and Base UI cannot announce
  // a span trigger. Its name starts with what it chooses and holds the visible text (WCAG 2.5.3).
  return (
    <Menu>
      <Menu.Trigger
        render={<Button variant="default" size="xs" compact rightSection={<IconChevronDown size={12} />} />}
      >
        <VisuallyHidden>{`${heading} `}</VisuallyHidden>
        {label}
      </Menu.Trigger>
      <Menu.Content side="bottom" align="start">
        {choices}
      </Menu.Content>
    </Menu>
  );
}
