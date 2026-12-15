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

const AppContent: React.FC = () => {
  const { role } = useApp();

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#08261B] flex flex-col font-sans antialiased selection:bg-emerald-500 selection:text-white">
      <Header />
      <div className="flex-1">
        {role === 'visitor' && <PlatformLanding />}
        {role === 'admin' && <SuperAdminDashboard />}
        {role === 'business' && <BusinessDashboard />}
        {role === 'customer' && <PublicMenuView />}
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
