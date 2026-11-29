import '@testing-library/jest-dom/vitest';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { apiRequest } from '../services/api';

describe('OFFERTRUST Authentication & API Client', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('renders LoginPage with branding, inputs, and password visibility toggle', () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </AuthProvider>
    );
    expect(screen.getByText('Welcome to OFFERTRUST')).toBeInTheDocument();
    expect(screen.getByText('Verify Every Offer, Protect Every Career.')).toBeInTheDocument();

    const pwdInput = screen.getByLabelText('Password') as HTMLInputElement;
    expect(pwdInput.type).toBe('password');
    fireEvent.click(screen.getByLabelText('Show password'));
    expect(pwdInput.type).toBe('text');
  });

  it('validates mismatched passwords on RegisterPage with accessible alert', async () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <RegisterPage />
        </MemoryRouter>
      </AuthProvider>
    );
    fireEvent.change(screen.getByLabelText('Full Name'), { target: { value: 'Aarav Sharma' } });
    fireEvent.change(screen.getByLabelText('Email Address'), { target: { value: 'aarav@student.edu' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'StrongPass123' } });
    fireEvent.change(screen.getByLabelText('Confirm Password'), { target: { value: 'Mismatch123' } });

    const submitButtons = screen.getAllByRole('button', { name: 'Create Account' });
    fireEvent.click(submitButtons[submitButtons.length - 1]);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/Passwords do not match/i);
  });

  it('returns clear diagnostic error when backend is unreachable', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(apiRequest('/auth/login', { method: 'POST' })).rejects.toThrow(
      /Unable to reach the OFFERTRUST backend server/i
    );
  });
});
