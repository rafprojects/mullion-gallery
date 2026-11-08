import { useState } from 'react';
import type { CSSProperties, FormEvent } from 'react';
import { IconMail, IconCheck, IconAlertCircle } from '@tabler/icons-react';
import { Trans, useTranslation } from 'react-i18next';
import type { ApiClient } from '@/services/apiClient';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';
import { uiRem, Stack, Text, Box, Alert, Button, TextInput } from '@/ui';

interface RequestAccessFormProps {
  campaignId: string;
  campaignTitle: string;
  apiClient: ApiClient;
}

type SubmitState = 'idle' | 'loading' | 'success' | 'error';

// [P81-B] Opaque, with the floating edge (designer, 2026-11-08): the panel sits on a locked card's dimmed photo,
// which a bright image can lift close to `surface`, so it carries the edge a surface that cannot know its ground needs.
const PANEL_STYLE: CSSProperties = {
  background: 'var(--mullion-color-surface)',
  borderRadius: 8,
  border: '1px solid var(--mullion-floating-bd)',
};

export function RequestAccessForm({ campaignId, campaignTitle, apiClient }: RequestAccessFormProps) {
  const { t } = useTranslation('mullion');
  const [email, setEmail] = useState('');
  const [submitState, setSubmitState] = useState<SubmitState>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitState('loading');
    setErrorMessage('');

    try {
      await apiClient.submitAccessRequest(campaignId, email.trim());
      setSubmitState('success');
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : t('raf_error_generic', 'Failed to submit request. Please try again.');
      setErrorMessage(msg);
      setSubmitState('error');
    }
  };

  if (submitState === 'success') {
    return (
      <Box
        padding="md"
        style={{ ...PANEL_STYLE, textAlign: 'center' }}
        onClick={(e) => e.stopPropagation()}
      >
        <IconCheck size={24} color="var(--mantine-color-green-4)" />
        <Text size="sm" style={{ marginTop: uiRem(0.375) }} tone="muted">
          {/* P64-C: no confirmation email is sent on submit anymore (that was a
              mail-bombing vector on this public endpoint); the requester hears
              back only once an admin resolves the request. */}
          {t('raf_check_email', 'Request submitted. You will receive an email once an administrator reviews it.')}
        </Text>
      </Box>
    );
  }

  return (
    <Box
      render={<form />}
      onSubmit={handleSubmit}
      padding="md"
      style={PANEL_STYLE}
      onClick={(e) => e.stopPropagation()}
    >
      <Stack gap="xs">
        <Text size="xs" weight={500} align="center" tone="muted">
          <Trans
            i18nKey="raf_request_to"
            values={{ title: campaignTitle }}
            components={{ strong: <Text render={<span />} weight={600} /> }}
            defaults="Request access to <strong>{{title}}</strong>"
          />
        </Text>

        {submitState === 'error' && (
          <Alert
            icon={<IconAlertCircle size={14} />}
            tone="danger"
            variant="light"
            padding="xs"
          >
            <Text size="xs">{errorMessage}</Text>
          </Alert>
        )}

        <TextInput
          placeholder={t('raf_email_ph', 'your@email.com')}
          value={email}
          onChange={(e) => setEmail(e.currentTarget.value)}
          type="email"
          required
          size="xs"
          leftSection={<IconMail size={14} />}
          aria-label={t('raf_email_aria', 'Email address')}
          disabled={submitState === 'loading'}
        />

        <Button
          type="submit"
          size="xs"
          variant="filled"
          loading={submitState === 'loading'}
          fullWidth
        >
          {t('raf_request_access', 'Request Access')}
        </Button>
      </Stack>
    </Box>
  );
}

setMullionDebugDisplayName(RequestAccessForm, 'RequestAccessForm');