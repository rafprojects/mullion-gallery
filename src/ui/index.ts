/**
 * `@/ui`: the component boundary (P78-A).
 *
 * Every UI primitive the app renders is named here, and this file is the only
 * place outside the theme adapter that is allowed to reach for a Mantine
 * package. Application code imports from `@/ui`; ESLint forbids a direct
 * `@mantine/*` import anywhere else except the files on the allow-list in
 * `eslint-rules/mantine-boundary-allowlist.json`, which only shrinks.
 *
 * In this phase every name below is a thin re-export: no behaviour is
 * re-implemented and nothing renders differently. As the in-house framework
 * lands (Phase 79 onward) a name moves one line at a time from
 * `@mantine/core` to a sibling module in this directory, so the export list
 * doubles as the migration ledger.
 *
 * Mantine's theme plumbing is deliberately absent. `MantineProvider`,
 * `useMantineTheme`, `mergeThemeOverrides` and the other eight are adapter
 * concerns belonging to `src/themes/` and `src/portalTarget.ts`, not to the
 * component surface the framework inherits. See docs/PHASE78_REPORT.md.
 */

// ── Layout and typography ──────────────────────────────────────────────────
export {
  Anchor,
  Divider,
} from '@mantine/core';

// [P81-A] Flipped to the framework, with their consumers' props rewritten by
// scripts/ui-codemod-pass2.mjs in the same commit. Importing the module also
// registers the component sheets into the style list (P79-B).
export {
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
  ColorInput,
  ColorSwatch,
  Confirmations,
  confirm,
  Container,
  CopyButton,
  Drawer,
  FileButton,
  Grid,
  Group,
  Menu,
  Modal,
  MultiSelect,
  Notifications,
  notify,
  NumberInput,
  Paper,
  Popover,
  PasswordInput,
  SegmentedControl,
  Select,
  SimpleGrid,
  Slider,
  Stack,
  Switch,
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
  type UiRenderOption,
  type UiSelectData,
  type UiSelectOption,
  type UiConfirmOptions,
  type UiNotifyOptions,
  type UiDialogTransition,
  type AlertProps,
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

// ── Overlays and navigation ────────────────────────────────────────────────
export {
  Accordion,
  Collapse,
  Pagination,
  Tabs,
} from '@mantine/core';

// ── Feedback and data display ──────────────────────────────────────────────
export {
  Image,
  Kbd,
  Loader,
  Progress,
  Skeleton,
  Table,
} from '@mantine/core';

// ── Structural utilities ───────────────────────────────────────────────────
export {
  FocusTrap,
  NativeScrollArea,
  Portal,
  ScrollArea,
  Transition,
} from '@mantine/core';

// ── Component types ────────────────────────────────────────────────────────
export type {
  NumberInputProps,
} from '@mantine/core';

/**
 * Vendor-named types renamed at the boundary. Nothing imports `@/ui` yet, so
 * the framework's own names can be established now rather than after 154
 * consumers have spelled the Mantine ones.
 */
export type {
  MantineSize as UiSize,
  MantineTransition as UiTransition,
  Primitive as UiPrimitiveValue,
} from '@mantine/core';

// ── Hooks ──────────────────────────────────────────────────────────────────
export {
  getHotkeyHandler,
  useDebouncedValue,
  useDisclosure,
  useElementSize,
  useLocalStorage,
  useMediaQuery,
  useMergedRef,
} from '@mantine/hooks';

// ── Imperative surfaces ────────────────────────────────────────────────────
export { useForm } from '@mantine/form';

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
export { useMullionTheme, useMullionScope, useMullionPortal, useUiLabels } from './provider/hooks';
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

// ── Framework: ink on a colour the theme does not own (P81-A) ──────────────
// Black or white against a user's colour, the better of two rather than a
// guarantee. See packages/theme-engine/src/componentTokens.ts.
export { inkOn } from '@mullion/theme-engine';

// The presentational components (P79-C) live in `./components` and are
// deliberately not re-exported here yet: this list is the migration ledger,
// and moving `Text` onto the framework here would move all 92 files that
// import it in one commit. Phase 81 flips them, name by name, with the
// consumers. Until then Storybook, the unit suite and the e2e showcase import
// `@/ui/components` directly.
