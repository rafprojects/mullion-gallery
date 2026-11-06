import { useCallback, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Group,
  Stack,
  Text,
  Box,
  Center,
  Badge,
  ActionIcon,
  Button,
  CopyButton,
  Checkbox,
  Switch,
  TextInput,
  notify,
  VisuallyHidden,
  Tooltip,
  MultiSelect,
  Modal,
  Divider,
  Loader,
} from '@/ui';
import { IconCopy, IconRefresh, IconTrash } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import type { ApiClient, WebhookEndpoint } from '@/services/apiClient';
import { getErrorMessage } from '@mullion/shared-utils';

// value + English default; the label is translated at the use site (t key set_wh_<event>).
const WEBHOOK_EVENTS = [
  { value: 'campaign.created', label: 'Campaign created' },
  { value: 'campaign.updated', label: 'Campaign updated' },
  { value: 'campaign.archived', label: 'Campaign archived' },
  { value: 'campaign.restored', label: 'Campaign restored' },
  { value: 'campaign.deleted', label: 'Campaign deleted' },
  { value: 'media.added', label: 'Media added' },
  { value: 'media.removed', label: 'Media removed' },
  { value: 'access.granted', label: 'Access granted' },
  { value: 'access.revoked', label: 'Access revoked' },
];

/** Translate the WEBHOOK_EVENTS labels via keys like `set_wh_campaign_created`. */
function useWebhookEventOptions() {
  const { t } = useTranslation('mullion');
  return WEBHOOK_EVENTS.map((e) => ({ value: e.value, label: t(`set_wh_${e.value.replace('.', '_')}`, e.label) }));
}

const QUERY_KEY = ['webhooks'] as const;
const MAX_ENDPOINTS = 5;

interface Props {
  apiClient: ApiClient;
}

interface AddFormState {
  url: string;
  events: string[];
  enabled: boolean;
}

function SecretReveal({ secret }: { secret: string }) {
  const { t } = useTranslation('mullion');
  return (
    <Box
      padding="xs"
      // [P81-B] A read-only well, on an input's fill (rule 13); Mantine's `dark-6` was below `surface` on a dark theme.
      style={{
        background: 'var(--mullion-color-surface2)',
        borderRadius: 4,
        fontFamily: 'monospace',
        fontSize: 12,
        wordBreak: 'break-all',
      }}
    >
      <Group justify="space-between" wrap="nowrap" gap="xs">
        <Text size="xs" font="mono" tone="success">
          {secret}
        </Text>
        <CopyButton value={secret}>
          {({ copied, copy }) => (
            <>
              <Tooltip label={copied ? t('set_wh_copied', 'Copied!') : t('set_wh_copy_secret', 'Copy secret')}>
                <ActionIcon size="sm" variant="subtle" onClick={copy} aria-label={t('set_wh_copy_secret', 'Copy secret')}>
                  <IconCopy size={14} />
                </ActionIcon>
              </Tooltip>
              {/* The confirmation is announced, since a tooltip gives assistive tech nothing (P81-A). */}
              <VisuallyHidden aria-live="polite">{copied ? t('set_wh_copied', 'Copied!') : ''}</VisuallyHidden>
            </>
          )}
        </CopyButton>
      </Group>
    </Box>
  );
}

function EndpointRow({
  endpoint,
  onToggleEnabled,
  onUpdateEvents,
  onRotateSecret,
  onDelete,
  isDeleting,
  isRotating,
  isUpdating,
}: {
  endpoint: WebhookEndpoint;
  onToggleEnabled: (idx: number, enabled: boolean) => void;
  onUpdateEvents: (idx: number, events: string[]) => void;
  onRotateSecret: (idx: number) => void;
  onDelete: (idx: number) => void;
  isDeleting: boolean;
  isRotating: boolean;
  isUpdating: boolean;
}) {
  const { t } = useTranslation('mullion');
  const eventOptions = useWebhookEventOptions();
  const [showEvents, setShowEvents] = useState(false);

  return (
    <Box
      padding="sm"
      // [P81-B] A divider between endpoints on the drawer's ground: `border`, not a rung (rule 13).
      style={{
        border: '1px solid var(--mullion-color-border)',
        borderRadius: 6,
      }}
    >
      <Stack gap="xs">
        <Group justify="space-between" wrap="nowrap">
          <Box style={{ flex: 1, minWidth: 0 }}>
            <Text size="sm" style={{ wordBreak: 'break-all' }}>
              {endpoint.url}
            </Text>
            <Text size="xs" tone="muted" font="mono">
              secret: ...{endpoint.secretHint.slice(-8)}
            </Text>
          </Box>
          <Group gap="xs" wrap="nowrap">
            <Switch
              size="sm"
              checked={endpoint.enabled}
              onChange={(checked) => onToggleEnabled(endpoint.index, checked)}
              disabled={isUpdating}
              label={endpoint.enabled ? t('set_wh_on', 'On') : t('set_wh_off', 'Off')}
            />
            <Tooltip label={t('set_wh_rotate', 'Rotate secret')}>
              <ActionIcon
                variant="subtle"
                loading={isRotating}
                onClick={() => onRotateSecret(endpoint.index)}
                aria-label={t('set_wh_rotate_for', 'Rotate secret for {{url}}', { url: endpoint.url })}
              >
                <IconRefresh size={16} />
              </ActionIcon>
            </Tooltip>
            <Tooltip label={t('set_wh_delete', 'Delete endpoint')}>
              <ActionIcon
                variant="subtle"
                tone="danger"
                loading={isDeleting}
                onClick={() => onDelete(endpoint.index)}
                aria-label={t('set_wh_delete_ep', 'Delete endpoint {{url}}', { url: endpoint.url })}
              >
                <IconTrash size={16} />
              </ActionIcon>
            </Tooltip>
          </Group>
        </Group>

        <Group gap="xs">
          {endpoint.events.length === 0 ? (
            <Badge tone="default" size="xs" variant="outline">
              {t('set_wh_all_events', 'All events')}
            </Badge>
          ) : (
            endpoint.events.map((ev) => (
              <Badge tone="default" key={ev} size="xs" variant="light">
                {ev}
              </Badge>
            ))
          )}
          <Button
            variant="subtle"
            size="xs" compact
            onClick={() => setShowEvents((v) => !v)}
            disabled={isUpdating}
          >
            {showEvents ? t('set_wh_hide_filter', 'Hide filter') : t('set_wh_edit_filter', 'Edit filter')}
          </Button>
        </Group>

        {showEvents && (
          <MultiSelect
            size="xs"
            data={eventOptions}
            value={endpoint.events}
            onChange={(events) => onUpdateEvents(endpoint.index, events)}
            placeholder={t('set_wh_all_events_ph', 'All events (leave empty to receive all)')}
            clearable
          />
        )}
      </Stack>
    </Box>
  );
}

export function WebhookSettingsSection({ apiClient }: Props) {
  const { t } = useTranslation('mullion');
  const eventOptions = useWebhookEventOptions();
  const queryClient = useQueryClient();

  const { data: endpoints = [], isLoading } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: () => apiClient.listWebhookEndpoints(),
    staleTime: 60_000,
  });

  const [addForm, setAddForm] = useState<AddFormState>({
    url: '',
    events: [],
    enabled: true,
  });
  const [newSecret, setNewSecret] = useState<string | null>(null);
  const [rotatedSecret, setRotatedSecret] = useState<string | null>(null);
  const [rotatedLabel, setRotatedLabel] = useState('');

  const invalidate = useCallback(
    () => queryClient.invalidateQueries({ queryKey: QUERY_KEY }),
    [queryClient],
  );

  const createMutation = useMutation({
    mutationFn: (data: { url: string; events: string[]; enabled: boolean }) =>
      apiClient.createWebhookEndpoint(data),
    onSuccess: (data) => {
      setNewSecret(data.secret);
      setAddForm({ url: '', events: [], enabled: true });
      invalidate();
    },
    onError: (err) => {
      notify.show({ color: 'red', message: getErrorMessage(err, t('set_wh_err_create', 'Failed to create webhook endpoint.')) });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (index: number) => apiClient.deleteWebhookEndpoint(index),
    onSuccess: invalidate,
    onError: (err) => {
      notify.show({ color: 'red', message: getErrorMessage(err, t('set_wh_err_delete', 'Failed to delete webhook endpoint.')) });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ index, data }: { index: number; data: { enabled?: boolean; events?: string[] } }) =>
      apiClient.updateWebhookEndpoint(index, data),
    onSuccess: invalidate,
    onError: (err) => {
      notify.show({ color: 'red', message: getErrorMessage(err, t('set_wh_err_update', 'Failed to update webhook endpoint.')) });
    },
  });

  const rotateMutation = useMutation({
    mutationFn: (index: number) => apiClient.rotateWebhookSecret(index),
    onSuccess: (data, index) => {
      invalidate();
      const ep = endpoints.find((e) => e.index === index);
      setRotatedLabel(ep?.url ?? t('set_wh_endpoint_n', 'Endpoint {{index}}', { index }));
      setRotatedSecret(data.secret);
    },
    onError: (err) => {
      notify.show({ color: 'red', message: getErrorMessage(err, t('set_wh_err_rotate', 'Failed to rotate webhook secret.')) });
    },
  });

  const handleCreate = useCallback(() => {
    if (!addForm.url.trim()) return;
    createMutation.mutate(addForm);
  }, [addForm, createMutation]);

  if (isLoading) {
    return (
      <Center paddingBlock="xl">
        <Loader size="sm" />
      </Center>
    );
  }

  return (
    <Stack gap="md">
      <Text size="sm" tone="muted">
        {t('set_wh_desc', 'Webhook endpoints receive signed HMAC-SHA256 POST requests when campaign events occur. Payloads include the event type, ISO timestamp, and event data. Use the {{header}} header to verify delivery authenticity.', { header: 'X-MULLION-Signature' })}
      </Text>

      {endpoints.length === 0 && (
        <Text size="sm" tone="muted">
          {t('set_wh_none', 'No webhook endpoints configured.')}
        </Text>
      )}

      {endpoints.map((ep) => (
        <EndpointRow
          key={ep.index}
          endpoint={ep}
          onToggleEnabled={(idx, enabled) => updateMutation.mutate({ index: idx, data: { enabled } })}
          onUpdateEvents={(idx, events) => updateMutation.mutate({ index: idx, data: { events } })}
          onRotateSecret={(idx) => rotateMutation.mutate(idx)}
          onDelete={(idx) => deleteMutation.mutate(idx)}
          isDeleting={deleteMutation.isPending && deleteMutation.variables === ep.index}
          isRotating={rotateMutation.isPending && rotateMutation.variables === ep.index}
          isUpdating={updateMutation.isPending && updateMutation.variables?.index === ep.index}
        />
      ))}

      {endpoints.length < MAX_ENDPOINTS && (
        <>
          <Divider label={t('set_wh_add', 'Add endpoint')} labelPosition="left" />
          <Stack gap="sm">
            <TextInput
              label={t('set_wh_url', 'URL')}
              placeholder="https://hooks.example.com/my-webhook"
              value={addForm.url}
              onChange={(e) => setAddForm((s) => ({ ...s, url: e.currentTarget.value }))}
              size="sm"
            />
            <MultiSelect
              label={t('set_wh_events_opt', 'Events (optional)')}
              description={t('set_wh_events_desc', 'Leave empty to receive all events.')}
              data={eventOptions}
              value={addForm.events}
              onChange={(events) => setAddForm((s) => ({ ...s, events }))}
              clearable
              size="sm"
            />
            <Checkbox
              label={t('set_wh_enabled', 'Enabled')}
              checked={addForm.enabled}
              onChange={(checked) => setAddForm((s) => ({ ...s, enabled: checked }))}
              size="sm"
            />
            <Box>
              <Button
                size="sm"
                onClick={handleCreate}
                loading={createMutation.isPending}
                disabled={!addForm.url.trim()}
              >
                {t('set_wh_add', 'Add endpoint')}
              </Button>
            </Box>
          </Stack>
        </>
      )}

      {/* One-time new-endpoint secret modal */}
      <Modal
        opened={newSecret !== null}
        onClose={() => setNewSecret(null)}
        title={t('set_wh_secret_title', 'Webhook secret — save this now')}
        size="md"
      >
        <Stack gap="sm">
          <Text size="sm">
            {t('set_wh_secret_body', 'This is the only time the full secret will be shown. Copy it and configure your endpoint to verify the {{header}} header using HMAC-SHA256.', { header: 'X-MULLION-Signature' })}
          </Text>
          {newSecret && <SecretReveal secret={newSecret} />}
          <Group justify="flex-end">
            <Button onClick={() => setNewSecret(null)}>{t('set_wh_done', 'Done')}</Button>
          </Group>
        </Stack>
      </Modal>

      {/* One-time rotated-secret modal */}
      <Modal
        opened={rotatedSecret !== null}
        onClose={() => setRotatedSecret(null)}
        title={t('set_wh_rotated_title', 'New webhook secret — save this now')}
        size="md"
      >
        <Stack gap="sm">
          <Text size="sm">
            {t('set_wh_rotated_body', 'The secret for {{label}} has been rotated. Update your endpoint receiver with this new value before closing.', { label: rotatedLabel })}
          </Text>
          {rotatedSecret && <SecretReveal secret={rotatedSecret} />}
          <Group justify="flex-end">
            <Button onClick={() => setRotatedSecret(null)}>{t('set_wh_done', 'Done')}</Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
