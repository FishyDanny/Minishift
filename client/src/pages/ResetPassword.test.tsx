import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import axios from 'axios';
import ResetPassword from './ResetPassword';
import ForgotPassword from './ForgotPassword';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
      </Routes>
    </MemoryRouter>,
  );

const type = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('ResetPassword', () => {
  beforeEach(() => jest.resetAllMocks());

  it('explains a link with no token instead of showing the form', () => {
    renderAt('/reset-password');
    expect(screen.getByText('This link is incomplete')).toBeInTheDocument();
    expect(screen.queryByLabelText(/new password/i)).not.toBeInTheDocument();
  });

  it('checks the password rule before calling the server', async () => {
    renderAt('/reset-password?token=abc');
    type(/^new password/i, 'short');
    type(/confirm new password/i, 'short');
    fireEvent.click(screen.getByRole('button', { name: 'Change password' }));
    expect(
      await screen.findByText(/at least 8 characters long/i),
    ).toBeInTheDocument();
    expect(mockedAxios.post).not.toHaveBeenCalled();
  });

  it('flags two passwords that do not match', () => {
    renderAt('/reset-password?token=abc');
    type(/^new password/i, 'NewHarbour2026');
    type(/confirm new password/i, 'NewHarbour2027');
    expect(
      screen.getAllByText('The two passwords do not match.').length,
    ).toBeGreaterThan(0);
  });

  it('sends the token with the new password and confirms', async () => {
    mockedAxios.post.mockResolvedValue({ data: { success: true } });
    renderAt('/reset-password?token=abc123');
    type(/^new password/i, 'NewHarbour2026');
    type(/confirm new password/i, 'NewHarbour2026');
    fireEvent.click(screen.getByRole('button', { name: 'Change password' }));
    await waitFor(() =>
      expect(screen.getByText('Password changed')).toBeInTheDocument(),
    );
    expect(mockedAxios.post).toHaveBeenCalledWith(
      expect.stringContaining('/auth/reset-password'),
      { token: 'abc123', password: 'NewHarbour2026' },
    );
  });
});

describe('ForgotPassword', () => {
  beforeEach(() => jest.resetAllMocks());

  it('shows the server message, which is the same for any address', async () => {
    mockedAxios.post.mockResolvedValue({
      data: {
        message:
          'If that email has a Minishift account, a reset link is on its way.',
      },
    });
    renderAt('/forgot-password');
    type(/email/i, 'pat@harbourside.test');
    fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }));
    expect(
      await screen.findByText(/a reset link is on its way/),
    ).toBeInTheDocument();
  });
});
