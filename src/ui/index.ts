/**
 * `@/ui`: the component boundary (P78-A).
 *
 * Every UI primitive the app renders is named here, and this file is the only
 * place outside the theme adapter that is allowed to reach for a Mantine
 * package. Application code imports from `@/ui`; ESLint forbids a direct
 * `@mantine/*` import anywhere else except the files on the allow-list in
 * `eslint-rules/mantine-boundary-allowlist.json`, which only shrinks.
 *
 * In Phase 78 every name below was a thin re-export. As the in-house
 * framework landed (Phase 79 onward) each name moved from `@mantine/core` to a
 * sibling module in this directory, and since P81-A's last batch none is left:
 * the barrel reaches for no Mantine package.
 *
 * Mantine's theme plumbing is deliberately absent. `MantineProvider`,
 * `useMantineTheme`, `mergeThemeOverrides` and the other eight are adapter
 * concerns belonging to `src/themes/` and `src/portalTarget.ts`, not to the
 * component surface the framework inherits. See docs/PHASE78_REPORT.md.
 */

// [P81-A] Flipped to the framework, with their consumers' props rewritten by
// scripts/ui-codemod-pass2.mjs in the same commit. Importing the module also
// registers the component sheets into the style list (P79-B).
export {
  Accordion,
  Anchor,
  ActionIcon,
  Alert,
  Autocomplete,
  Badge,
  Box,
  Button,
  Card,
  Center,
  Checkbox,
  Chip,
  CloseButton,
  Collapse,
  ColorInput,
  ColorSwatch,
  Confirmations,
  confirm,
  Container,
  CopyButton,
  Divider,
  Drawer,
  FileButton,
  Grid,
  Group,
  Image,
  Kbd,
  Loader,
  Menu,
  Modal,
  MultiSelect,
  Notifications,
  notify,
  NumberInput,
  Paper,
  Popover,
  Progress,
  PasswordInput,
  Pagination,
  ScrollArea,
  SegmentedControl,
  Select,
  SimpleGrid,
  Skeleton,
  Slider,
  Stack,
  Switch,
  Tabs,
  Table,
  TagsInput,
  Text,
  Textarea,
  TextInput,
  Title,
  Tooltip,
  UnstyledButton,
  VisuallyHidden,
  type ActionIconProps,
  type AutocompleteProps,
  type ColorInputProps,
  type DrawerProps,
  type ModalProps,
  type SelectProps,
  type SliderProps,
  type UiRenderOption,
  type UiSelectData,
  type UiSelectOption,
  type UiConfirmOptions,
  type UiNotifyOptions,
  type UiDialogTransition,
  type AlertProps,
  // The role glyph for a tone, for a status shown outside an Alert or a notification (P81-B).
  resolveRoleGlyph,
  type BadgeProps,
  type BoxProps,
  type ButtonProps,
  type CardProps,
  type CenterProps,
  type ContainerProps,
  type GridProps,
  type GroupProps,
  type PaperProps,
  type SimpleGridProps,
  type StackProps,
  type TextProps,
  type TitleProps,
} from './components';

// [P81-B] The custom properties a surface may set to fit a component to its ground or density.
export { UI_HOOKS } from './styles/hooks';

// ── Hooks and shortcuts (P81-A) ────────────────────────────────────────────
// Written for the framework, replacing the seven the app took from
// `@mantine/hooks`; shortcuts are in ARIA's `aria-keyshortcuts` syntax. `useForm`
// had one caller, the login form, which keeps its own two fields.
export {
  useDebouncedValue,
  useDisclosure,
  useElementSize,
  useLocalStorage,
  useMediaQuery,
  useMergedRef,
  type UiDisclosureHandlers,
  type UiLocalStorageOptions,
} from './hooks';
export {
  ariaKeyshortcuts,
  getHotkeyHandler,
  matchesShortcut,
  normalizeShortcut,
  shortcutFromEvent,
  shortcutKeys,
  type UiHotkeyItem,
  type UiHotkeyOptions,
  type UiPlatform,
} from './hotkeys';

// ── Framework: provider and theme registry (P79-A) ─────────────────────────
// The first names on this surface that are ours rather than re-exports. The
// provider owns scope, tokens, colour scheme, portal container, lock and
// follow, persistence and runtime themes; see src/ui/provider/MullionProvider.tsx.
export {
  MullionProvider,
  type MullionProviderProps,
  type MullionScope,
  type MullionMode,
  type MullionPersistence,
} from './provider/MullionProvider';
export { useMullionTheme, useMullionScope, useMullionPortal, useUiLabels, useMullionColors } from './provider/hooks';
// [P81-A] The framework's own control names; a root provider takes them translated.
export { UI_LABELS_EN, type UiLabels } from './provider/labels';
export { usePageHost } from './components/pageHost';
export type { MullionThemeManager, MullionScopeValue, MullionScopeMode } from './provider/mullionContexts';
export {
  BRAND_THEME_ID,
  defineTheme,
  groupThemes,
  hasTheme,
  getThemeEntry,
  listThemes,
  listThemeGroups,
  resolveThemeId,
  themeSwatches,
  type DefineThemeResult,
  type MullionThemeEntry,
  type MullionThemeGroup,
} from './provider/registry';
export { buildTokenSheet } from './provider/tokenSheet';

// ── Framework: style delivery (P79-B) ──────────────────────────────────────
// One registration list, adopted by the provider into every tree it paints.
// The app registers the sheets it still needs in src/appStyles.ts.
export {
  adoptUiStyles,
  hasAdoptedUiStyles,
  listUiStyles,
  registerUiStyles,
  uiStylesText,
  UI_STYLES_ATTR,
  type UiStyleSheetOptions,
} from './styles/uiStyles';

// ── Framework: the layer scale (P79-C) ─────────────────────────────────────
// Chrome reads a step by name rather than writing a z-index, which is the one
// form the host offset can reach. See src/ui/styles/layers.ts.
export { uiLayer, type UiLayer } from './styles/layers';

// ── Framework: the size basis (P81-F) ──────────────────────────────────────
// One rem is a design rem on every host, whatever the host sets its root to.
// `uiRem` writes an inline length in that basis. See src/ui/styles/rootScale.ts.
export { measureRootScale, uiRem, useRootScale } from './styles/rootScale';

// ── Framework: the breakpoints (P81-A) ─────────────────────────────────────
// Constants, since a media query cannot read a token. See src/ui/styles/breakpoints.ts.
export { UI_BREAKPOINTS, uiBreakpointPx, type UiBreakpoint } from './styles/breakpoints';

// ── Framework: ink on a colour the theme does not own (P81-A) ──────────────
// Black or white against a user's colour, the better of two rather than a
// guarantee. See packages/theme-engine/src/componentTokens.ts.
export { inkOn } from '@mullion/theme-engine';

// The framework's own tests, stories and the e2e showcase import `./components`
// directly. [P81-A] Every name above is the framework's; the boundary test fails
// a file that takes one from Mantine, apart from the held files P81-B moves.
