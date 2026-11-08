import { useEffect, useState } from 'react';
import { Stack, Group, Text, SimpleGrid, Center, Badge, Card, Modal, Loader } from '@/ui';
import { IconLayoutGrid } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import type { ApiClient, CampaignTemplate } from '@/services/apiClient';
import classes from './TemplatePickerModal.module.scss';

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

          {/* [P81-B] Designer, 2026-11-08: the name is what a template is picked by, so it takes the card's width and
              wraps to two lines; where it came from is a badge at the foot; one hover for every card. */}
          {templates.map((tpl) => (
            <Card
              key={tpl.id}
              raised elevated
              radius="md"
              padding="md"
              className={classes.card!}
              data-testid="template-picker-card"
              onClick={() => pick(tpl)}
            >
              <Stack gap="3xs" className={classes.body!}>
                <Text weight={600} size="sm" lineClamp={2}>{tpl.name}</Text>
                {tpl.description && (
                  <Text size="xs" tone="muted" lineClamp={2}>{tpl.description}</Text>
                )}
                <Badge size="xs" variant="light" tone="default" className={classes.foot!}>
                  {tpl.source === 'builtin' ? t('admin_tpick_builtin', 'Built-in') : t('admin_tpick_custom', 'Custom')}
                </Badge>
              </Stack>
            </Card>
          ))}
        </SimpleGrid>
      )}
    </Modal>
  );
}
