import { memo } from 'react';
import type { ApiClient } from '@/services/apiClient';
import type { TypographyOverride } from '@/types';
import type { SettingsData } from '@/contexts/SettingsStore';
import type { CustomFontEntry } from '@/components/Common/TypographyEditor';
import { TypographySettingsSection } from '../TypographySettingsSection';
import type { SpecimenTexts } from '../typographyElements';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';

interface SettingsTypographyTabProps {
  apiClient: ApiClient;
  customFonts: CustomFontEntry[];
  setCustomFonts: (fonts: CustomFontEntry[]) => void;
  typographyOverrides: Record<string, TypographyOverride>;
  updateSetting: <K extends keyof SettingsData>(key: K, value: SettingsData[K]) => void;
  updateTypoOverride: (elementId: string, override: TypographyOverride) => void;
  /** P53-A: gates the font-delete action (system-admin only). */
  isSystemAdmin?: boolean;
  /** The gallery's theme, for the specimens (P81-B). */
  themeId?: string | undefined;
  texts?: SpecimenTexts | undefined;
}

export const SettingsTypographyTab = memo(function SettingsTypographyTab({
  apiClient,
  customFonts,
  setCustomFonts,
  typographyOverrides,
  updateSetting,
  updateTypoOverride,
  isSystemAdmin = false,
  themeId,
  texts,
}: SettingsTypographyTabProps) {
  return (
    <TypographySettingsSection
      apiClient={apiClient}
      customFonts={customFonts}
      typographyOverrides={typographyOverrides}
      onFontsChange={(fonts) => setCustomFonts(fonts)}
      onResetAll={() => updateSetting('typographyOverrides', {})}
      onOverrideChange={updateTypoOverride}
      isSystemAdmin={isSystemAdmin}
      themeId={themeId}
      texts={texts}
    />
  );
});
setMullionDebugDisplayName(SettingsTypographyTab, 'SettingsPanel:TypographyTab');
