import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { uiRem, TextInput, PasswordInput, Button, Paper, Title, Text, Stack, Alert } from '@/ui';

interface LoginFormProps {
  onSubmit: (email: string, password: string) => Promise<void>;
  compact?: boolean;
  minPasswordLength?: number | undefined;
}

export function LoginForm({ onSubmit, compact = false, minPasswordLength = 6 }: LoginFormProps) {
  const { t } = useTranslation('mullion');
  // [P81-A] Two fields need no form library: Mantine's `useForm` checked both on submit and
  // cleared a field's error as it was edited, and so does this.
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState<Record<'email' | 'password', string | null>>({ email: null, password: null });
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const check = (next: typeof values) => ({
    email: /^\S+@\S+\.\S+$/.test(next.email) ? null : t('login_email_error', 'Enter a valid email'),
    password:
      next.password.trim().length >= minPasswordLength
        ? null
        : t('login_password_error', `Password must be at least ${minPasswordLength} character${minPasswordLength === 1 ? '' : 's'}`, { count: minPasswordLength }),
  });

  const field = (name: 'email' | 'password') => ({
    value: values[name],
    error: errors[name],
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      const value = event.currentTarget.value;
      setValues((current) => ({ ...current, [name]: value }));
      setErrors((current) => ({ ...current, [name]: null }));
    },
  });

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = check(values);
    setErrors(found);
    if (found.email || found.password) return;
    setError(null);
    setIsSubmitting(true);
    try {
      await onSubmit(values.email, values.password);
    } catch (err) {
      if (err instanceof Error && err.message) {
        setError(err.message);
      } else {
        setError(t('login_error_generic', 'Login failed. Check your credentials.'));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const content = (
    <Stack gap="lg">
      {!compact && (
        <Stack gap="xs">
          <Title order={2} size={4}>{t('login_title', 'Sign in')}</Title>
          <Text tone="muted" size="sm">
            {t('login_subtitle', 'Access private campaigns with your WordPress account.')}
          </Text>
        </Stack>
      )}

      <TextInput
        label={t('login_email_label', 'Email')}
        type="email"
        placeholder={t('login_email_placeholder', 'you@example.com')}
        required
        {...field('email')}
      />

      <PasswordInput
        label={t('login_password_label', 'Password')}
        placeholder={t('login_password_placeholder', 'Enter your password')}
        required
        {...field('password')}
      />

      {/* [P81-B] No "Error" title (designer, 2026-11-03): the glyph says error and the message says which. */}
      {error && (
        <Alert tone="danger" role="alert" aria-live="assertive">
          {error}
        </Alert>
      )}

      <Button type="submit" loading={isSubmitting} fullWidth>
        {isSubmitting ? t('login_submitting', 'Signing in...') : t('login_submit', 'Sign in')}
      </Button>
    </Stack>
  );

  if (compact) {
    return (
      <form onSubmit={handleSubmit}>
        {content}
      </form>
    );
  }

  return (
    // [P81-B] A card on the page went up a rung, so it carries rule 13's edge and its shadow, not a divider.
    <Paper
      padding="xl"
      radius="md"
      elevated
      shadow="sm"
      render={<form onSubmit={handleSubmit} />}
      style={{ maxWidth: uiRem(26), marginInline: 'auto', marginBlock: 'var(--mullion-spacing-xl, var(--mantine-spacing-xl))' }}
    >
      {content}
    </Paper>
  );
}

LoginForm.displayName = 'LoginForm';
