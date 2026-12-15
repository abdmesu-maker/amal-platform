/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/common/Header';
import { Toast } from './components/common/Toast';
import { PlatformLanding } from './components/landing/PlatformLanding';
import { SuperAdminDashboard } from './components/admin/SuperAdminDashboard';
import { BusinessDashboard } from './components/business/BusinessDashboard';
import { PublicMenuView } from './components/customer/PublicMenuView';
import { PasswordReset } from './components/auth/PasswordReset';

const AppContent: React.FC = () => {
  const { role } = useApp();
  const path = window.location.pathname;

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#08261B] flex flex-col font-sans antialiased selection:bg-emerald-500 selection:text-white">
      <Header />
      <div className="flex-1">
        {path === '/' && <PlatformLanding />}
        {path === '/reset-password' && <PasswordReset />}
        {path === '/admin' && role === 'admin' && <SuperAdminDashboard />}
        {path === '/admin' && role !== 'admin' && (
          <main className="max-w-xl mx-auto p-10 text-center space-y-4">
            <h1 className="text-2xl font-black">Administrator access required</h1>
            <a className="text-emerald-700 underline" href="/">Sign in through AMAL</a>
          </main>
        )}
        {path === '/dashboard' && role === 'business' && <BusinessDashboard />}
        {path === '/dashboard' && role !== 'business' && (
          <main className="max-w-xl mx-auto p-10 text-center space-y-4">
            <h1 className="text-2xl font-black">Business owner sign-in required</h1>
            <a className="text-emerald-700 underline" href="/">Sign in through AMAL</a>
          </main>
        )}
        {path.startsWith('/m/') && <PublicMenuView />}
        {path !== '/' && path !== '/admin' && path !== '/dashboard' && !path.startsWith('/m/') && (
          <main className="max-w-xl mx-auto p-10 text-center">
            <h1 className="text-2xl font-black">Page unavailable</h1>
            <a className="text-emerald-700 underline" href="/">Return to AMAL</a>
          </main>
        )}
      </div>
      <Toast />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
