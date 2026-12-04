import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from './LanguageContext';
import Navbar from '../components/Navbar/Navbar';
import Home from '../components/Home/Home';
import Services from '../components/Services/Services';
import Complaints from '../components/Complaints/Complaints';
import AdminDashboard from '../components/Admin/AdminDashboard';
import AdminComplaints from '../components/Admin/AdminComplaints';

const renderWithProviders = (ui) =>
  render(
    <LanguageProvider>
      <MemoryRouter>{ui}</MemoryRouter>
    </LanguageProvider>
  );

describe('Karnataka Emblem & English/Kannada i18n', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  test('renders Karnataka emblem, excludes Marathi, and switches & persists Kannada across pages', () => {
    const { unmount } = renderWithProviders(<Navbar />);

    const emblem = screen.getByAltText(/Karnataka Government Emblem/i);
    expect(emblem).toBeInTheDocument();
    expect(screen.getByText('GramConnect')).toBeInTheDocument();
    expect(screen.getByText('Digital Grampanchayat Portal')).toBeInTheDocument();

    const select = screen.getByLabelText('Language');
    expect(select.value).toBe('en');
    expect(screen.queryByText(/मराठी/)).not.toBeInTheDocument();
    expect(screen.getByText('ಕನ್ನಡ')).toBeInTheDocument();
    expect(screen.getByText('Home')).toBeInTheDocument();

    fireEvent.change(select, { target: { value: 'kn' } });
    expect(localStorage.getItem('gramconnect_language')).toBe('kn');
    expect(document.documentElement.lang).toBe('kn');
    expect(screen.getByText('ಮುಖಪುಟ')).toBeInTheDocument();
    expect(screen.getByText('ಸೇವೆಗಳು')).toBeInTheDocument();

    // Simulate page refresh / remount
    unmount();
    renderWithProviders(<Navbar />);
    expect(screen.getByLabelText('Language').value).toBe('kn');
    expect(screen.getByText('ಮುಖಪುಟ')).toBeInTheDocument();

    // Switch back to English
    fireEvent.change(screen.getByLabelText('Language'), { target: { value: 'en' } });
    expect(localStorage.getItem('gramconnect_language')).toBe('en');
    expect(screen.getByText('Home')).toBeInTheDocument();
  });

  test('translates Home and Services pages into Kannada', () => {
    localStorage.setItem('gramconnect_language', 'kn');
    renderWithProviders(
      <>
        <Home />
        <Services />
      </>
    );

    expect(screen.getByText('ಗ್ರಾಮ ಸೇವೆಗಳ ಪೋರ್ಟಲ್')).toBeInTheDocument();
    expect(screen.getByText('ದೂರು')).toBeInTheDocument();
    expect(screen.getByText('ನಮ್ಮ ದೃಷ್ಟಿ')).toBeInTheDocument();
  });

  test('translates authenticated Citizen Complaints dashboard into Kannada', async () => {
    localStorage.setItem('gramconnect_language', 'kn');
    localStorage.setItem('token', 'fake-cit-token');
    localStorage.setItem(
      'user',
      JSON.stringify({ id: 'u1', fullName: 'Asha', role: 'user', village: 'Mysuru' })
    );

    global.fetch = jest.fn((url) => {
      if (url.includes('/api/auth/me')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve({ user: { id: 'u1', fullName: 'Asha', role: 'user', village: 'Mysuru' } }),
        });
      }
      if (url.includes('/api/complaints/my')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve({
              complaints: [
                {
                  _id: 'c1',
                  complaintId: 'CMP-2026-KNTEST',
                  title: 'Test Pipe Issue',
                  category: 'Water Supply',
                  village: 'Mysuru',
                  location: 'Ward 5',
                  description: 'Leakage near school',
                  status: 'Submitted',
                  images: [],
                  createdAt: new Date().toISOString(),
                },
              ],
            }),
        });
      }
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) });
    });

    renderWithProviders(<Complaints />);

    expect(await screen.findByText('ಗ್ರಾಮ ದೂರು ಪೋರ್ಟಲ್')).toBeInTheDocument();
    expect(screen.getByText('ದೂರು ನೋಂದಾಯಿಸಿ')).toBeInTheDocument();
    expect(screen.getByText(/ಟ್ರ್ಯಾಕ್ ಮತ್ತು ದೂರು ಇತಿಹಾಸ/)).toBeInTheDocument();
    expect(screen.getByText('ದೂರು ಸಲ್ಲಿಸಿ')).toBeInTheDocument();

    fireEvent.click(screen.getByText(/ಟ್ರ್ಯಾಕ್ ಮತ್ತು ದೂರು ಇತಿಹಾಸ/));
    expect(await screen.findByText('CMP-2026-KNTEST')).toBeInTheDocument();
    expect(screen.getAllByText('ಸಲ್ಲಿಸಲಾಗಿದೆ').length).toBeGreaterThan(0);
  });

  test('translates Official Dashboard and Manage Complaints into Kannada', async () => {
    localStorage.setItem('gramconnect_language', 'kn');
    localStorage.setItem('token', 'fake-off-token');
    localStorage.setItem(
      'user',
      JSON.stringify({ id: 'o1', fullName: 'Suresh', role: 'sarpanch' })
    );

    global.fetch = jest.fn((url) => {
      if (url.includes('/api/auth/me')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve({ user: { id: 'o1', fullName: 'Suresh', role: 'sarpanch' } }),
        });
      }
      if (url.includes('/api/complaints/admin/stats')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve({ total: 1, pending: 1, resolvedTotal: 0, overdue: 0, rejected: 0 }),
        });
      }
      if (url.includes('/api/complaints/admin/employees')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve({ employees: [] }),
        });
      }
      if (url.includes('/api/complaints/admin/all')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve({ complaints: [], villages: ['Mysuru'] }),
        });
      }
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) });
    });

    renderWithProviders(
      <>
        <AdminDashboard />
        <AdminComplaints />
      </>
    );

    await waitFor(() => {
      expect(screen.getByText('ಸರ್ಕಾರಿ ಅಧಿಕಾರಿ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್')).toBeInTheDocument();
    });
    expect(screen.getAllByText('ದೂರು ನಿರ್ವಹಣೆ').length).toBeGreaterThan(0);
    expect(screen.getByText('CSV ಡೌನ್‌ಲೋಡ್')).toBeInTheDocument();
    expect(screen.getByText('PDF ಡೌನ್‌ಲೋಡ್')).toBeInTheDocument();
  });
});
