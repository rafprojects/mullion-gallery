import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '../../test/test-utils';
import { LoginForm } from './LoginForm';

describe('LoginForm', () => {
  it('shows provider error message on failed submit', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error('Invalid credentials'));

    render(<LoginForm onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'test@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/password/i, { selector: 'input' }), {
      target: { value: 'bad-pass' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Invalid credentials')).toBeInTheDocument();
  });

  // [P81-B] Designer, 2026-11-03: the glyph already says error and the message says which one, so the
  // alert carries no "Error" title.
  it('shows a failure as the message alone, with no title', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error('Incorrect password.'));
    render(<LoginForm onSubmit={onSubmit} />);
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'test@example.com' } });
    fireEvent.change(screen.getByLabelText(/password/i, { selector: 'input' }), { target: { value: 'bad-pass' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/^Incorrect password\.$/);
    expect(alert).toHaveAttribute('data-mullion-tone', 'danger');
  });

  // [P81-A] What Mantine's useForm did here, held before the form keeps its own state. The inputs are
  // `required` and `type="email"`, so the browser's own check stops an empty or malformed address first;
  // these values pass it and fail the form's (an address without a dot, a short password).
  const email = () => screen.getByLabelText(/email/i);
  const password = () => screen.getByLabelText(/password/i, { selector: 'input' });

  it('checks both fields on submit and sends nothing until they pass', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<LoginForm onSubmit={onSubmit} minPasswordLength={6} />);
    fireEvent.change(email(), { target: { value: 'ana@example' } });
    fireEvent.change(password(), { target: { value: 'abc' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Enter a valid email')).toBeInTheDocument();
    expect(screen.getByText(/Password must be at least 6/)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('clears a field\'s error as it is edited, and sends the values as typed', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<LoginForm onSubmit={onSubmit} />);
    fireEvent.change(email(), { target: { value: 'ana@example' } });
    fireEvent.change(password(), { target: { value: 'abc' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Enter a valid email')).toBeInTheDocument();

    fireEvent.change(email(), { target: { value: 'ana@example.com' } });
    expect(screen.queryByText('Enter a valid email')).not.toBeInTheDocument();
    // The other field's error stays until that field is edited.
    expect(screen.getByText(/Password must be at least/)).toBeInTheDocument();

    fireEvent.change(password(), { target: { value: 'harbour1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await vi.waitFor(() => expect(onSubmit).toHaveBeenCalledWith('ana@example.com', 'harbour1'));
  });
});
