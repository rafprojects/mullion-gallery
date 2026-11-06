import { useEffect, useState, type CSSProperties } from 'react';
import { Stack, Group, Text, SimpleGrid, Center, Badge, Card, Modal, Loader } from '@/ui';
import { IconLayoutGrid } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import type { ApiClient, CampaignTemplate } from '@/services/apiClient';
import classes from './TemplatePickerModal.module.scss';

type TemplateCardStyle = CSSProperties & Record<'--mullion-glow-color', string>;

function buildTemplateCardStyle(glowColor: string): TemplateCardStyle {
  return {
    cursor: 'pointer',
    '--mullion-glow-color': glowColor,
  };
}

interface Props {
  opened: boolean;
  onClose: () => void;
  apiClient: ApiClient;
  /** Null = "Start Blank" selected. */
  onSelect: (template: CampaignTemplate | null) => void;
}

export function TemplatePickerModal({ opened, onClose, apiClient, onSelect }: Props) {
  const { t } = useTranslation('mullion');
  const [templates, setTemplates] = useState<CampaignTemplate[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!opened) return;
    setLoading(true);
    apiClient.listCampaignTemplates()
      .then(setTemplates)
      .catch(() => setTemplates([]))
      .finally(() => setLoading(false));
  }, [opened, apiClient]);

  const pick = (template: CampaignTemplate | null) => {
    onSelect(template);
    onClose();
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={t('admin_tpick_title', 'Choose a starting point')}
      size="lg"
      centered
    >
      {loading ? (
        <Center paddingBlock="xl"><Loader size="sm" /></Center>
      ) : (
        <SimpleGrid cols={{ base: 1, xs: 2, sm: 3 }} spacing="sm">
          {/* Always-first "Start Blank" card */}
          <Card
            raised elevated
            radius="md"
            padding="md"
            className={classes.card!}
            data-testid="template-picker-card"
            // [P81-B] The blank card has no accent, so its hover glow is the theme's neutral stroke, not Mantine's grey.
            style={buildTemplateCardStyle('var(--mullion-color-border-strong)')}
            onClick={() => pick(null)}
          >
            <Stack gap="3xs">
              <Group gap="xs" wrap="nowrap">
                <IconLayoutGrid size={16} />
                <Text weight={600} size="sm" truncate>{t('admin_tpick_start_blank', 'Start Blank')}</Text>
              </Group>
              <Text size="xs" tone="muted">{t('admin_tpick_no_settings', 'No pre-configured settings.')}</Text>
            </Stack>
          </Card>

          {templates.map((tpl) => {
            const glowColor =
              tpl.source === 'builtin'
                ? 'var(--mantine-color-blue-6)'
                : 'var(--mantine-color-green-6)';
            return (
              <Card
                key={tpl.id}
                raised elevated
                radius="md"
                padding="md"
                className={classes.card!}
                data-testid="template-picker-card"
                style={buildTemplateCardStyle(glowColor)}
                onClick={() => pick(tpl)}
              >
                <Stack gap="3xs">
                  <Group gap="xs" wrap="nowrap" justify="space-between">
                    <Text weight={600} size="sm" truncate style={{ flex: 1 }}>{tpl.name}</Text>
                    <Badge size="xs" variant="light" tone="default">
                      {tpl.source === 'builtin' ? t('admin_tpick_builtin', 'Built-in') : t('admin_tpick_custom', 'Custom')}
                    </Badge>
                  </Group>
                  {tpl.description && (
                    <Text size="xs" tone="muted" lineClamp={2}>{tpl.description}</Text>
                  )}
                </Stack>
              </Card>
            );
          })}
        </SimpleGrid>
      )}
    </Modal>
  );
}
