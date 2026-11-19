import { fireEvent, render, screen } from '@testing-library/react';
import LoginSignup from './LoginSignup';

test('shows and hides the password when the eye button is clicked', () => {
  render(<LoginSignup />);

  const passwordInput = screen.getByPlaceholderText('Password');
  const toggleButton = screen.getByRole('button', { name: 'Show password' });

  fireEvent.change(passwordInput, { target: { value: 'secret123' } });
  fireEvent.click(toggleButton);

  expect(passwordInput).toHaveAttribute('type', 'text');
  expect(passwordInput).toHaveValue('secret123');
  expect(screen.getByRole('button', { name: 'Hide password' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  fireEvent.click(screen.getByRole('button', { name: 'Hide password' }));

  expect(passwordInput).toHaveAttribute('type', 'password');
  expect(screen.getByRole('button', { name: 'Show password' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
});
